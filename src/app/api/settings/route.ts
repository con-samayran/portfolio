import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { updateSiteSettings } from '@/lib/store';
import { SiteSettings } from '@/types/portfolio';

export async function PUT(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as SiteSettings;
    const saved = await updateSiteSettings(body);
    return NextResponse.json(saved);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update settings.' },
      { status: 500 }
    );
  }
}
