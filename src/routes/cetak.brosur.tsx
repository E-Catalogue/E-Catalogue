import { createFileRoute, redirect } from '@tanstack/react-router';
import { getAccessToken } from '@/core/api/token';
import { BrochurePrintPage } from '@/features/brochure/BrochurePrintPage';

export const Route = createFileRoute('/cetak/brosur')({
  beforeLoad: () => {
    if (!getAccessToken()) throw redirect({ to: '/login' });
  },
  validateSearch: (search: Record<string, unknown>): { mode?: 'pdf'; slug?: string } => ({
    mode: search.mode === 'pdf' ? 'pdf' : undefined,
    slug: typeof search.slug === 'string' && search.slug ? search.slug : undefined,
  }),
  component: function CetakBrosurRoute() {
    const { mode, slug } = Route.useSearch();
    return <BrochurePrintPage autoPrint={mode === 'pdf'} slug={slug} />;
  },
});
