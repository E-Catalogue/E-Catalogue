import { createFileRoute, notFound } from '@tanstack/react-router';
import { BrochureDemoPage } from '@/features/brochure/BrochureDemoPage';

// Halaman demo desain brosur — hanya tersedia di mode development.
export const Route = createFileRoute('/brosur-demo')({
  beforeLoad: () => {
    if (!import.meta.env.DEV) throw notFound();
  },
  validateSearch: (search: Record<string, unknown>): { case?: string } => ({ case: typeof search.case === 'string' ? search.case : undefined }),
  component: function BrosurDemoRoute() {
    const search = Route.useSearch();
    return <BrochureDemoPage initialCase={search.case} />;
  },
});
