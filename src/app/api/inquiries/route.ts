import { NextRequest, NextResponse } from 'next/server';
import { createInquiry } from '@/lib/store';
import { PortfolioTab } from '@/types/portfolio';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      name?: string;
      email?: string;
      discipline?: PortfolioTab;
      message?: string;
    };

    if (!body.name?.trim() || !body.email?.trim() || !body.message?.trim()) {
      return NextResponse.json(
        { error: 'Please fill in your name, email, and message.' },
        { status: 400 }
      );
    }

    const inquiry = await createInquiry({
      name: body.name.trim(),
      email: body.email.trim(),
      discipline: body.discipline === 'video' ? 'video' : 'uiux',
      message: body.message.trim(),
    });

    return NextResponse.json(inquiry, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to submit inquiry.' },
      { status: 500 }
    );
  }
}
