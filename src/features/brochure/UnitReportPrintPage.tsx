import { useEffect, useMemo, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileDown, FileSpreadsheet, Loader2 } from 'lucide-react';
import { Button } from '@/shared/components/ui/Button';
import { usePublicSiteSettings } from '@/features/cms/cms.hooks';
import { cmsImageUrl } from '@/features/cms/cms.api';
import { formatDate, formatNumber } from '@/core/utils/format';
import { notifyApiError } from '@/core/api/notify';
import { printStore, unitReportApi } from './brochure.api';
import { applyPrintPage, waitForImages } from './brochure.print';
import { Centered } from './BrochurePrintPage';
import type { UnitReport } from './brochure.types';

const STATUS_LABEL: Record<string, string> = { INVENTORY: 'Inventory', READY_STOCK: 'Ready Stock', HOLD: 'Hold', SOLD: 'Terjual' };
const STATUS_STYLE: Record<string, string> = {
  INVENTORY: 'bg-slate-100 text-slate-700', READY_STOCK: 'bg-emerald-50 text-emerald-700', HOLD: 'bg-amber-50 text-amber-700', SOLD: 'bg-zinc-900 text-white',
};
const rp = (value: number | null) => (value == null ? '—' : formatNumber(Math.round(value)));

/** Tab cetak Report Stok (A4 landscape, tabel) — format berbeda dari brosur. */
export const UnitReportPrintPage = ({ autoPrint }: { autoPrint?: boolean }) => {
  const filter = useMemo(() => printStore.loadReport(), []);
  const query = useQuery({ queryKey: ['unit-report', 'print', filter], queryFn: () => unitReportApi.data(filter!), enabled: !!filter, staleTime: Infinity });
  const printed = useRef(false);

  useEffect(() => { applyPrintPage('A4 landscape', '10mm'); document.title = 'Report Stok Unit'; }, []);
  useEffect(() => {
    if (!autoPrint || printed.current || !query.data) return;
    printed.current = true;
    const t = setTimeout(async () => { await waitForImages(); window.print(); }, 500);
    return () => clearTimeout(t);
  }, [autoPrint, query.data]);

  if (!filter) return <Centered>Filter report tidak ditemukan. Buka kembali dari menu Inventori → Report Stok.</Centered>;
  if (query.isLoading) return <Centered><Loader2 className="animate-spin text-primary" /> Menyiapkan report…</Centered>;
  if (query.isError || !query.data) return <Centered>Report gagal dimuat. Coba muat ulang halaman.</Centered>;

  const exportExcel = async () => {
    try { await unitReportApi.exportExcel(filter); } catch (error) { notifyApiError(error, 'Gagal mengunduh Excel.'); }
  };

  return (
    <div className="min-h-screen bg-[#EEEAE6] print:bg-white">
      <div className="sticky top-0 z-30 border-b border-black/5 bg-white/90 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-[1180px] items-center justify-between gap-3 px-4 py-3">
          <div>
            <p className="text-sm font-extrabold text-ink">Report Stok Unit</p>
            <p className="text-[11px] font-semibold text-muted">{query.data.rows.length} unit · A4 Landscape</p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" icon={<FileSpreadsheet size={14} />} onClick={exportExcel}>Excel</Button>
            <Button size="sm" icon={<FileDown size={14} />} onClick={() => window.print()}>Cetak / PDF</Button>
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-[1180px] p-4 print:p-0">
        <ReportSheet report={query.data} />
      </div>
    </div>
  );
};

export const ReportSheet = ({ report }: { report: UnitReport }) => {
  const { data: site } = usePublicSiteSettings();
  const logo = cmsImageUrl('site', site?.logoFilename);
  const s = report.summary;
  const cost = report.includeCost;
  const f = report.filters;
  const filterText = [
    f.statusUnits?.length ? `Status: ${f.statusUnits.map((x) => STATUS_LABEL[x]).join(', ')}` : 'Semua status',
    f.tahunMin || f.tahunMax ? `Tahun ${f.tahunMin ?? '…'}–${f.tahunMax ?? '…'}` : null,
    f.transmisi ? `Transmisi ${f.transmisi === 'AUTOMATIC' ? 'AT' : 'MT'}` : null,
    f.otrMin != null || f.otrMax != null ? `OTR ${f.otrMin != null ? rp(f.otrMin) : '…'}–${f.otrMax != null ? rp(f.otrMax) : '…'}` : null,
    f.unitIds?.length ? `${f.unitIds.length} unit dipilih` : null,
    f.dateField && (f.dateFrom || f.dateTo) ? `Tgl ${({ PURCHASE: 'beli', READY: 'ready', SOLD: 'terjual' } as Record<string, string>)[f.dateField]} ${f.dateFrom ? formatDate(f.dateFrom) : '…'} – ${f.dateTo ? formatDate(f.dateTo) : '…'}` : null,
  ].filter(Boolean).join(' · ');

  const cards = [
    { label: 'Total unit', value: formatNumber(s.totalUnits) },
    { label: 'Ready stock', value: formatNumber(s.byStatus.READY_STOCK ?? 0) },
    { label: 'Hold / Inventory', value: `${s.byStatus.HOLD ?? 0} / ${s.byStatus.INVENTORY ?? 0}` },
    { label: 'Terjual', value: formatNumber(s.soldUnits) },
    { label: 'Nilai OTR stok', value: `Rp ${rp(s.stockOtrValue)}` },
    ...(cost ? [{ label: 'Nilai HPP stok', value: `Rp ${rp(s.stockCostValue)}` }] : []),
    { label: 'Nilai terjual', value: `Rp ${rp(s.soldValue)}` },
    { label: 'Rata-rata umur stok', value: s.avgStockAgeDays != null ? `${s.avgStockAgeDays} hari` : '—' },
  ];

  return (
    <div className="report-sheet bg-white p-6 text-[11px] text-zinc-900 shadow-sm print:p-0 print:shadow-none">
      <div className="flex items-center justify-between border-b-4 border-zinc-900 pb-3">
        <div className="flex items-center gap-3">
          <img src={logo ?? '/logo.jpeg'} alt="" className="h-11 w-11 rounded-xl bg-black object-cover" />
          <div>
            <p className="text-[15px] font-extrabold uppercase tracking-tight">{site?.companyName || 'GM MOBILINDO'}</p>
            <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#E8732C]">{site?.tagline || 'Used Car Specialist'}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-[17px] font-extrabold uppercase">Report Stok Unit</p>
          <p className="text-[10px] font-semibold text-zinc-500">Dicetak {new Date(report.generatedAt).toLocaleString('id-ID')}</p>
        </div>
      </div>
      <div className="h-1 w-full bg-gradient-to-r from-[#E8732C] to-[#F5B544]" />
      <p className="mt-2 text-[10px] font-semibold text-zinc-500">{filterText}</p>

      <div className="mt-3 grid grid-cols-4 gap-2 lg:grid-cols-8 print:grid-cols-8">
        {cards.map((card) => (
          <div key={card.label} className="rounded-lg border border-zinc-200 px-2.5 py-2">
            <p className="text-[8.5px] font-bold uppercase tracking-wide text-zinc-500">{card.label}</p>
            <p className="mt-0.5 text-[12px] font-extrabold">{card.value}</p>
          </div>
        ))}
      </div>

      <table className="report-table mt-3 w-full border-collapse">
        <thead>
          <tr className="bg-zinc-900 text-left text-[9px] uppercase tracking-wide text-white">
            {['No', 'Unit', 'Plat', 'Thn / KM', 'Trans', 'Investor', 'Status', 'Tgl Beli', 'Umur', ...(cost ? ['Harga Beli', 'HPP'] : []), 'OTR', 'Terjual'].map((h) => (
              <th key={h} className={`px-2 py-1.5 font-bold ${['Harga Beli', 'HPP', 'OTR', 'Terjual', 'Umur'].includes(h) ? 'text-right' : ''}`}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {report.rows.map((row, index) => (
            <tr key={row.id} className="border-b border-zinc-100 odd:bg-zinc-50/60">
              <td className="px-2 py-1.5 text-zinc-500">{index + 1}</td>
              <td className="px-2 py-1.5"><p className="font-bold uppercase">{row.name}</p><p className="text-[9px] text-zinc-500">{[row.merek, row.tipe, row.branch?.nama].filter(Boolean).join(' · ')}</p></td>
              <td className="px-2 py-1.5 whitespace-nowrap">{row.platNomor}</td>
              <td className="px-2 py-1.5 whitespace-nowrap">{row.tahun}<span className="text-zinc-500"> · {formatNumber(row.kilometer)}</span></td>
              <td className="px-2 py-1.5">{row.transmisi === 'AUTOMATIC' ? 'AT' : 'MT'}</td>
              <td className="px-2 py-1.5">{row.fundingLabel}</td>
              <td className="px-2 py-1.5"><span className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${STATUS_STYLE[row.statusUnit]}`}>{STATUS_LABEL[row.statusUnit]}</span>{row.soldAt && <p className="mt-0.5 text-[9px] text-zinc-500">{formatDate(row.soldAt)}</p>}</td>
              <td className="px-2 py-1.5 whitespace-nowrap">{formatDate(row.tanggalPembelian)}</td>
              <td className="px-2 py-1.5 text-right">{row.stockAgeDays != null ? `${row.stockAgeDays} hr` : '—'}</td>
              {cost && <td className="px-2 py-1.5 text-right tabular-nums">{rp(row.purchaseCost)}</td>}
              {cost && <td className="px-2 py-1.5 text-right tabular-nums">{rp(row.hpp)}</td>}
              <td className="px-2 py-1.5 text-right font-bold tabular-nums">{rp(row.otrPrice)}</td>
              <td className="px-2 py-1.5 text-right tabular-nums">{rp(row.soldPrice)}</td>
            </tr>
          ))}
          {!report.rows.length && <tr><td colSpan={cost ? 13 : 11} className="py-8 text-center text-zinc-500">Tidak ada unit sesuai filter.</td></tr>}
        </tbody>
      </table>
    </div>
  );
};
