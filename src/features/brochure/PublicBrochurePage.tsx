import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { brochureApi, brochurePublicUrl } from './brochure.api';
import { BrochureViewer } from './BrochureViewer';
import { Centered } from './BrochurePrintPage';
import { waLink } from './brochure.layout';

/** Halaman publik brosur (/brosur/:slug) — tanpa login, data unit live. */
export const PublicBrochurePage = ({ slug }: { slug: string }) => {
  const query = useQuery({
    queryKey: ['public', 'brochure', slug],
    queryFn: () => brochureApi.getPublic(slug),
    retry: false,
    staleTime: 60_000,
  });

  if (query.isLoading) return <Centered><Loader2 className="animate-spin text-primary" /> Memuat brosur…</Centered>;
  if (query.isError || !query.data) {
    return (
      <Centered>
        <div className="space-y-3">
          <p className="text-base font-extrabold text-ink">Brosur tidak ditemukan</p>
          <p>Link brosur sudah tidak aktif atau salah ketik.</p>
          <Link to="/katalog" className="inline-block rounded-xl bg-primary px-4 py-2 text-[13px] font-bold text-white">Lihat Katalog</Link>
        </div>
      </Centered>
    );
  }

  const data = query.data;
  const firstSales = data.sales[0];
  return (
    <>
      <BrochureViewer data={data} isPublic shareUrl={brochurePublicUrl(slug)} />
      {firstSales && (
        <a
          href={waLink(firstSales.phone)}
          target="_blank"
          rel="noopener noreferrer"
          className="fixed bottom-5 right-5 z-40 rounded-full bg-[#25D366] px-5 py-3 text-[13px] font-extrabold text-white shadow-lg print:hidden"
        >
          Tanya via WhatsApp
        </a>
      )}
    </>
  );
};
