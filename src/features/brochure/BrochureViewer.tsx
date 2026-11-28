import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Copy, Download, FileDown, ImageDown, Share2 } from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';
import { Button } from '@/shared/components/ui/Button';
import { notifyApiError } from '@/core/api/notify';
import { copyText } from './brochure.utils';
import { BrochurePages, ScaledBrochure } from './BrochureSheet';
import { sizePreset } from './brochure.sizes';
import { applyPrintPage, downloadPagesAsPng, waitForImages } from './brochure.print';
import type { ResolvedBrochure } from './brochure.types';

interface BrochureViewerProps {
  data: ResolvedBrochure;
  shareUrl?: string;
  autoPrint?: boolean;
  /** Header kiri toolbar (judul / tombol kembali). */
  leading?: ReactNode;
  /** Mode publik: tampilkan tombol share WA. */
  isPublic?: boolean;
}

/** Tampilan brosur layar penuh + toolbar (PDF via dialog cetak, PNG, salin link, share WA). */
export const BrochureViewer = ({ data, shareUrl, autoPrint, leading, isPublic }: BrochureViewerProps) => {
  const pageRefs = useRef<(HTMLDivElement | null)[]>([]);
  const printRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);
  const preset = sizePreset(data.layout.size);
  const autoPrinted = useRef(false);

  useEffect(() => {
    applyPrintPage(preset.page);
    document.title = `${data.title || 'Brosur'} — ${data.site.companyName || 'GM Mobilindo'}`;
  }, [preset.page, data.title, data.site.companyName]);

  const print = async () => {
    applyPrintPage(preset.page);
    await waitForImages(printRef.current ?? document);
    window.print();
  };

  useEffect(() => {
    if (!autoPrint || autoPrinted.current) return;
    autoPrinted.current = true;
    const t = setTimeout(() => { void print(); }, 600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPrint]);

  const downloadPng = async () => {
    setExporting(true);
    try {
      await downloadPagesAsPng(pageRefs.current, data.title || 'brosur');
    } catch (error) {
      notifyApiError(error, 'Gagal membuat gambar. Pastikan semua foto termuat lalu coba lagi.');
    } finally {
      setExporting(false);
    }
  };

  const shareWa = () => {
    if (!shareUrl) return;
    const text = `${data.title}${data.highlight ? ` — ${data.highlight}` : ''}\n${data.site.companyName || ''}\n${shareUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  };

  const nativeShare = async () => {
    if (!shareUrl) return;
    if (navigator.share) {
      try { await navigator.share({ title: data.title, text: data.highlight || data.title, url: shareUrl }); } catch { /* dibatalkan */ }
    } else {
      void copyText(shareUrl);
    }
  };

  return (
    <div className="min-h-screen bg-[#EEEAE6] print:bg-white">
      <div className="sticky top-0 z-30 border-b border-black/5 bg-white/90 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">{leading ?? (
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold text-ink">{data.title}</p>
              <p className="text-[11px] font-semibold text-muted">{data.items.length} unit · {preset.label} ({preset.hint})</p>
            </div>
          )}</div>
          <div className="flex flex-wrap items-center gap-2">
            {shareUrl && <Button size="sm" variant="secondary" icon={<Copy size={14} />} onClick={() => copyText(shareUrl)}>Salin Link</Button>}
            {shareUrl && <Button size="sm" variant="secondary" icon={<FaWhatsapp size={14} />} onClick={shareWa}>WhatsApp</Button>}
            {shareUrl && isPublic && <Button size="sm" variant="secondary" icon={<Share2 size={14} />} onClick={nativeShare}>Bagikan</Button>}
            <Button size="sm" variant="secondary" icon={<ImageDown size={14} />} loading={exporting} onClick={downloadPng}>Unduh Gambar</Button>
            <Button size="sm" icon={isPublic ? <Download size={14} /> : <FileDown size={14} />} onClick={print}>{isPublic ? 'Unduh PDF' : 'Cetak / PDF'}</Button>
          </div>
        </div>
      </div>

      {data.unavailableCount > 0 && !isPublic && (
        <div className="mx-auto mt-4 max-w-3xl rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-center text-[12px] font-semibold text-amber-800 print:hidden">
          {data.unavailableCount} unit tidak ditampilkan karena sudah tidak Ready Stock / tidak tersedia.
        </div>
      )}

      {/* Layar: di-scale agar pas */}
      <div className="mx-auto max-w-5xl px-3 py-6 print:hidden">
        <div className="mx-auto" style={{ maxWidth: preset.width }}>
          <ScaledBrochure data={data} shareUrl={shareUrl} pageRefs={pageRefs} />
        </div>
      </div>

      {/* Cetak: ukuran asli, satu halaman per lembar */}
      <div ref={printRef} className="print-pages hidden print:block">
        <BrochurePages data={data} shareUrl={shareUrl} gap={0} />
      </div>
    </div>
  );
};
