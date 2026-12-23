import { isAdminAuthenticated } from '@/lib/auth';
import { getPortfolioState } from '@/lib/store';
import { SEED_PROJECTS, SEED_RESUME, SEED_SETTINGS } from '@/lib/seed';
import { PortfolioApp } from '@/components/PortfolioApp';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function HomePage() {
  let state = {
    settings: SEED_SETTINGS,
    projects: SEED_PROJECTS,
    resume: SEED_RESUME,
  };
  let authenticated = false;

  try {
    const [loadedState, authed] = await Promise.all([
      getPortfolioState(),
      isAdminAuthenticated(),
    ]);
    state = loadedState;
    authenticated = authed;
  } catch {
    // Graceful fallback to seed state if storage/auth fails
  }

  const visibleProjects = authenticated
    ? state.projects
    : state.projects.filter((p) => p.visible);

  return (
    <PortfolioApp
      initialSettings={state.settings}
      initialProjects={visibleProjects}
      initialResume={state.resume}
      initialAuthenticated={authenticated}
    />
  );
}
