import { createFileRoute, redirect } from '@tanstack/react-router';
import { getAccessToken } from '@/core/api/token';
import { UnitReportPrintPage } from '@/features/brochure/UnitReportPrintPage';

export const Route = createFileRoute('/cetak/report')({
  beforeLoad: () => {
    if (!getAccessToken()) throw redirect({ to: '/login' });
  },
  validateSearch: (search: Record<string, unknown>): { mode?: 'pdf' } => ({
    mode: search.mode === 'pdf' ? 'pdf' : undefined,
  }),
  component: function CetakReportRoute() {
    const { mode } = Route.useSearch();
    return <UnitReportPrintPage autoPrint={mode === 'pdf'} />;
  },
});
