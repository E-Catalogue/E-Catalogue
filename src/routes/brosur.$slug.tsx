import { createFileRoute } from '@tanstack/react-router';
import { PublicBrochurePage } from '@/features/brochure/PublicBrochurePage';

export const Route = createFileRoute('/brosur/$slug')({
  component: function BrosurPublicRoute() {
    const { slug } = Route.useParams();
    return <PublicBrochurePage slug={slug} />;
  },
});
