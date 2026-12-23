import { isAdminAuthenticated } from '@/lib/auth';
import { getPortfolioState } from '@/lib/store';
import { PortfolioApp } from '@/components/PortfolioApp';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [state, authenticated] = await Promise.all([
    getPortfolioState(),
    isAdminAuthenticated(),
  ]);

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
