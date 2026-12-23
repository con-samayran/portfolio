import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { updateResumeConfig } from '@/lib/store';
import { ResumeConfig } from '@/types/portfolio';

export async function PUT(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as ResumeConfig;
    const saved = await updateResumeConfig({
      ...body,
      updatedAt: new Date().toISOString(),
    });
    return NextResponse.json(saved);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update resume.' },
      { status: 500 }
    );
  }
}
