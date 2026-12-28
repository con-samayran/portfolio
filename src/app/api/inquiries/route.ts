import { NextRequest, NextResponse } from 'next/server';
import { createInquiry, getPortfolioState } from '@/lib/store';
import { PortfolioTab } from '@/types/portfolio';

const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 5;
const rateLog = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const prev = (rateLog.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (prev.length >= RATE_MAX_REQUESTS) {
    rateLog.set(ip, prev);
    return true;
  }
  prev.push(now);
  rateLog.set(ip, prev);
  return false;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip') ||
      'unknown';

    if (isRateLimited(ip)) {
      return NextResponse.json(
        { error: 'Too many inquiries sent recently. Please wait a few minutes or email directly.' },
        { status: 429 }
      );
    }

    const body = (await req.json()) as {
      name?: string;
      email?: string;
      discipline?: PortfolioTab;
      message?: string;
      website?: string; // Spam honeypot
    };

    // Honeypot triggered
    if (body.website && body.website.trim().length > 0) {
      return NextResponse.json({ error: 'Invalid submission.' }, { status: 400 });
    }

    const name = body.name?.trim() || '';
    const email = body.email?.trim() || '';
    const message = body.message?.trim() || '';
    const discipline: PortfolioTab = body.discipline === 'video' ? 'video' : 'uiux';

    if (!name || !email || !message) {
      return NextResponse.json(
        { error: 'Please fill in your name, email, and project details.' },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    if (message.length < 10) {
      return NextResponse.json(
        { error: 'Please include a bit more detail in your message (at least 10 characters).' },
        { status: 400 }
      );
    }

    const resendKey = process.env.RESEND_API_KEY?.trim();
    if (!resendKey) {
      return NextResponse.json(
        {
          error:
            'Email delivery is not configured yet (missing RESEND_API_KEY on server). Please reach out via the direct email link.',
        },
        { status: 503 }
      );
    }

    const { settings } = await getPortfolioState();
    const toEmail = process.env.CONTACT_TO_EMAIL?.trim() || settings.email?.trim();
    if (!toEmail) {
      return NextResponse.json(
        {
          error:
            'No destination email address is configured. Set CONTACT_TO_EMAIL or Contact Email in Site Settings.',
        },
        { status: 503 }
      );
    }

    const fromEmail =
      process.env.CONTACT_FROM_EMAIL?.trim() ||
      `${settings.displayName || 'Samayran'} Portfolio <onboarding@resend.dev>`;
    const disciplineLabel =
      discipline === 'video' ? 'Video Editing & Color' : 'UI/UX Product Design';

    const emailHtml = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background: #0b0c10; color: #f4f4f5; border-radius: 12px; border: 1px solid #27272a;">
        <p style="font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase; color: #a78bfa; margin: 0 0 8px;">New Portfolio Inquiry · ${escapeHtml(settings.domainLabel || 'samayran.in')}</p>
        <h2 style="margin: 0 0 20px; font-size: 20px; color: #ffffff;">${escapeHtml(disciplineLabel)}</h2>
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 14px;">
          <tr><td style="padding: 8px 0; color: #a1a1aa; width: 120px;">Name</td><td style="padding: 8px 0; color: #ffffff; font-weight: 600;">${escapeHtml(name)}</td></tr>
          <tr><td style="padding: 8px 0; color: #a1a1aa;">Email</td><td style="padding: 8px 0; color: #ffffff;"><a href="mailto:${escapeHtml(email)}" style="color: #a78bfa;">${escapeHtml(email)}</a></td></tr>
          <tr><td style="padding: 8px 0; color: #a1a1aa;">Discipline</td><td style="padding: 8px 0; color: #ffffff;">${escapeHtml(disciplineLabel)}</td></tr>
        </table>
        <div style="padding: 16px; background: #141418; border-radius: 8px; border: 1px solid #27272a;">
          <p style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.12em; color: #a1a1aa; margin: 0 0 8px;">Project Details</p>
          <p style="margin: 0; font-size: 14px; line-height: 1.6; white-space: pre-wrap; color: #e4e4e7;">${escapeHtml(message)}</p>
        </div>
      </div>
    `;

    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        reply_to: email,
        subject: `[${settings.domainLabel || 'samayran.in'}] ${disciplineLabel} Inquiry from ${name}`,
        html: emailHtml,
        text: `New ${disciplineLabel} inquiry from ${name} (${email}):\n\n${message}`,
      }),
    });

    if (!resendRes.ok) {
      const errBody = await resendRes.text();
      return NextResponse.json(
        {
          error: `Email delivery failed (${resendRes.status}): ${errBody.slice(0, 180)}`,
        },
        { status: 502 }
      );
    }

    const inquiry = await createInquiry({
      name,
      email,
      discipline,
      message,
    });

    return NextResponse.json({ ...inquiry, emailSent: true }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to submit inquiry.' },
      { status: 500 }
    );
  }
}
