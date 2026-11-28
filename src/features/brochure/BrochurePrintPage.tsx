import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { brochureApi, brochurePublicUrl, printStore } from './brochure.api';
import { BrochureViewer } from './BrochureViewer';

/** Tab cetak admin: konfigurasi dikirim dari modal lewat localStorage. */
export const BrochurePrintPage = ({ autoPrint, slug }: { autoPrint?: boolean; slug?: string }) => {
  const config = useMemo(() => printStore.loadBrochure(), []);
  const query = useQuery({
    queryKey: ['brochure', 'print', config],
    queryFn: () => brochureApi.preview(config!),
    enabled: !!config,
    staleTime: Infinity,
  });

  if (!config) return <Centered>Konfigurasi brosur tidak ditemukan. Buka kembali dari menu Inventori → Cetak Brosur.</Centered>;
  if (query.isLoading) return <Centered><Loader2 className="animate-spin text-primary" /> Menyiapkan brosur…</Centered>;
  if (query.isError || !query.data) return <Centered>Brosur gagal dimuat. Coba muat ulang halaman.</Centered>;

  return <BrochureViewer data={query.data} autoPrint={autoPrint} shareUrl={slug ? brochurePublicUrl(slug) : undefined} />;
};

export const Centered = ({ children }: { children: React.ReactNode }) => (
  <div className="flex min-h-screen items-center justify-center gap-2 bg-background px-6 text-center text-sm font-semibold text-muted">{children}</div>
);
