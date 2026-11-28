import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ClipboardList, Eye, FileDown, FileSpreadsheet } from 'lucide-react';
import { Modal } from '@/shared/components/ui/Modal';
import { Button } from '@/shared/components/ui/Button';
import { notifyApiError } from '@/core/api/notify';
import { formatCurrency } from '@/core/utils/format';
import { useDebouncedValue } from '@/features/master/useDebouncedValue';
import { brochureApi, printStore, unitReportApi } from './brochure.api';
import { UnitFilterPanel, inputCls, labelCls } from './UnitFilterPanel';
import { emptyFilter, type ReportFilter, type ReportSort } from './brochure.types';

const STATUS_LABEL: Record<string, string> = { INVENTORY: 'Inventory', READY_STOCK: 'Ready', HOLD: 'Hold', SOLD: 'Terjual' };
const SORTS: { value: ReportSort; label: string }[] = [
  { value: 'NAME', label: 'Nama unit' },
  { value: 'TAHUN', label: 'Tahun terbaru' },
  { value: 'OTR', label: 'OTR tertinggi' },
  { value: 'STOCK_AGE', label: 'Umur stok terlama' },
  { value: 'PURCHASE_DATE', label: 'Tanggal beli terbaru' },
  { value: 'SOLD_DATE', label: 'Tanggal terjual terbaru' },
];

/** Modal Report Stok — semua status (termasuk terjual) untuk riwayat stok. Output: Preview Web, PDF, Excel. */
export const UnitReportModal = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const [filter, setFilter] = useState<ReportFilter>({ ...emptyFilter(), sortBy: 'NAME' });
  const [pickSpecific, setPickSpecific] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const optionsQ = useQuery({ queryKey: ['brochure', 'options'], queryFn: brochureApi.options, enabled: open, staleTime: 60_000 });
  const debounced = useDebouncedValue(filter, 350);
  const candidatesQ = useQuery({
    queryKey: ['unit-report', 'candidates', { ...debounced, unitIds: [] }],
    queryFn: () => unitReportApi.candidates({ ...debounced, unitIds: [] }),
    enabled: open,
    placeholderData: (prev) => prev,
  });
  const candidates = useMemo(() => candidatesQ.data ?? [], [candidatesQ.data]);
  const candidateIds = useMemo(() => new Set(candidates.map((c) => c.id)), [candidates]);
  const selectedIds = useMemo(() => filter.unitIds.filter((id) => candidateIds.has(id)), [filter.unitIds, candidateIds]);
  const effective: ReportFilter = pickSpecific ? { ...filter, unitIds: selectedIds } : { ...filter, unitIds: [] };
  const count = pickSpecific ? selectedIds.length : candidates.length;

  const toggleUnit = (id: string) => setFilter((f) => ({ ...f, unitIds: f.unitIds.includes(id) ? f.unitIds.filter((x) => x !== id) : [...f.unitIds, id] }));
  const allSelected = candidates.length > 0 && candidates.every((c) => selectedIds.includes(c.id));

  const openPrint = (pdf: boolean) => {
    printStore.saveReport(effective);
    window.open(`/cetak/report${pdf ? '?mode=pdf' : ''}`, '_blank', 'noopener');
  };
  const excel = async () => {
    setDownloading(true);
    try { await unitReportApi.exportExcel(effective); } catch (error) { notifyApiError(error, 'Gagal mengunduh Excel.'); } finally { setDownloading(false); }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Report Stok Unit"
      subtitle="Riwayat stok: Inventory, Ready, Hold, dan Terjual — PDF tabel & Excel"
      icon={<ClipboardList size={18} />}
      size="xl"
      blockWhileMutating={false}
      footer={(
        <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[12px] font-semibold text-muted">{candidatesQ.isFetching ? 'Menghitung…' : `${count} unit akan dicetak`}</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={<Eye size={15} />} disabled={!count} onClick={() => openPrint(false)}>Preview Web</Button>
            <Button variant="secondary" icon={<FileDown size={15} />} disabled={!count} onClick={() => openPrint(true)}>PDF</Button>
            <Button icon={<FileSpreadsheet size={15} />} disabled={!count} loading={downloading} onClick={excel}>Excel</Button>
          </div>
        </div>
      )}
    >
      <div className="space-y-5">
        <UnitFilterPanel filter={filter} onChange={(next) => setFilter((f) => ({ ...f, ...next }))} options={optionsQ.data} showStatus showDate />
        <label className="block max-w-xs"><span className={labelCls}>Urutkan</span>
          <select className={inputCls} value={filter.sortBy} onChange={(e) => setFilter({ ...filter, sortBy: e.target.value as ReportSort })}>
            {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </label>

        <div className="rounded-2xl border border-border">
          <label className="flex items-center gap-2 border-b border-divider px-3 py-2.5 text-[12px] font-extrabold text-ink">
            <input type="checkbox" className="accent-[var(--color-primary)]" checked={pickSpecific} onChange={(e) => setPickSpecific(e.target.checked)} />
            Pilih unit tertentu saja (checklist)
          </label>
          {pickSpecific && (
            <>
              <div className="flex items-center justify-between bg-surface-soft px-3 py-2">
                <label className="flex items-center gap-2 text-[12px] font-bold text-ink">
                  <input type="checkbox" className="accent-[var(--color-primary)]" checked={allSelected} onChange={() => setFilter((f) => ({ ...f, unitIds: allSelected ? [] : candidates.map((c) => c.id) }))} />
                  Pilih semua ({candidates.length})
                </label>
                <span className="text-[11px] font-bold text-muted">{selectedIds.length} dipilih</span>
              </div>
              <div className="max-h-72 divide-y divide-divider overflow-y-auto scrollbar-slim">
                {candidates.map((c) => (
                  <label key={c.id} className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-surface-soft">
                    <input type="checkbox" className="accent-[var(--color-primary)]" checked={filter.unitIds.includes(c.id)} onChange={() => toggleUnit(c.id)} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-extrabold uppercase text-ink">{c.name}</p>
                      <p className="truncate text-[11px] font-semibold text-muted">{c.platNomor} · {c.tahun} · {c.transmisi === 'AUTOMATIC' ? 'AT' : 'MT'}{c.investor ? ` · ${c.investor.name}` : ''}</p>
                    </div>
                    <span className="rounded bg-surface-soft px-1.5 py-0.5 text-[10px] font-extrabold text-ink-soft">{STATUS_LABEL[c.statusUnit]}</span>
                    <span className="w-20 text-right text-[12px] font-bold text-ink">{c.otrPrice != null ? formatCurrency(c.otrPrice, { compact: true }) : '—'}</span>
                  </label>
                ))}
                {!candidates.length && <p className="px-4 py-8 text-center text-[13px] text-muted">Tidak ada unit sesuai filter.</p>}
              </div>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
};
