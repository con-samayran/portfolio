import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { exportBackup, getPortfolioState, importBackup } from '@/lib/store';
import { PortfolioBackup } from '@/types/portfolio';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(req: NextRequest) {
  try {
    const isAdmin = await isAdminAuthenticated();
    const includeAll = req.nextUrl.searchParams.get('all') === '1' && isAdmin;
    const isExport = req.nextUrl.searchParams.get('export') === '1' && isAdmin;

    if (isExport) {
      const backup = await exportBackup();
      return NextResponse.json(backup);
    }

    const state = await getPortfolioState();
    const projects = includeAll
      ? state.projects
      : state.projects.filter((p) => p.visible);

    return NextResponse.json({
      settings: state.settings,
      projects,
      resume: state.resume,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load portfolio.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  try {
    const backup = (await req.json()) as PortfolioBackup;
    await importBackup(backup);
    const updated = await getPortfolioState();
    return NextResponse.json(updated);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to import backup.' },
      { status: 400 }
    );
  }
}
