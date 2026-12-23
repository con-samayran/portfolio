import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import {
  getAnalyticsSummary,
  recordAnalyticsEvent,
  resetAnalytics,
} from '@/lib/store';
import { ActivityItem, PortfolioTab } from '@/types/portfolio';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  try {
    const summary = await getAnalyticsSummary();
    return NextResponse.json(summary);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load analytics.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      type?: ActivityItem['type'];
      detail?: string;
      tab?: PortfolioTab;
    };

    if (!body.type) {
      return NextResponse.json({ error: 'Event type is required.' }, { status: 400 });
    }

    await recordAnalyticsEvent(
      body.type,
      body.detail || body.type,
      body.tab
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to record analytics event.' },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  try {
    await resetAnalytics();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to reset analytics.' },
      { status: 500 }
    );
  }
}
