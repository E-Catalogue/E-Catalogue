import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Car, Check, Copy, ExternalLink, Eye, FileDown, ImageDown, Link2, Loader2, Megaphone, Palette, Power, RefreshCw } from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';
import { Modal } from '@/shared/components/ui/Modal';
import { Button } from '@/shared/components/ui/Button';
import { notifyApiError } from '@/core/api/notify';
import { formatCurrency, formatDate, formatNumber } from '@/core/utils/format';
import { cmsImageUrl } from '@/features/cms/cms.api';
import { useDebouncedValue } from '@/features/master/useDebouncedValue';
import { brochureApi, brochurePublicUrl, printStore } from './brochure.api';
import { SIZE_PRESETS, sizePreset } from './brochure.sizes';
import { ScaledBrochure } from './BrochureSheet';
import { countBrochurePages } from './brochure.layout';
import { downloadPagesAsPng } from './brochure.print';
import { copyText } from './brochure.utils';
import { Chip, MoneyInput, UnitFilterPanel, inputCls, labelCls } from './UnitFilterPanel';
import { emptyFilter, type BrochureCandidate, type BrochureConfig, type BrochureItemConfig, type BrochureShare, type UnitFilter } from './brochure.types';

const BADGES = ['', 'Hot Deal', 'Baru Masuk', 'Harga Spesial', 'Low KM', 'Istimewa', 'Nego'];

const defaultBrochureConfig = (): BrochureConfig => ({
  title: 'Promo Spesial',
  subtitle: '',
  highlight: '',
  autoHighlight: true,
  size: 'A4_PORTRAIT',
  columns: 2,
  scale: 1,
  theme: 'DARK',
  layoutMode: 'AUTO',
  featured: false,
  accentColor: null,
  includeHold: false,
  show: { otr: true, dp: true, installment: true, km: false, color: false, leasing: false, qr: true, address: true, social: true },
  salesIds: [],
  footerNote: '*Harga & angsuran dapat berubah sewaktu-waktu, syarat dan ketentuan berlaku.',
  items: [],
});

type Tab = 'unit' | 'tampilan' | 'link';

const offerLabel = (o: BrochureCandidate['offers'][number]) =>
  `${o.leasingName ?? 'Leasing'} · DP ${o.dpAmount != null ? formatCurrency(o.dpAmount, { compact: true }) : '-'} · ${o.installmentAmount != null ? formatCurrency(o.installmentAmount, { compact: true }) : '-'} x${o.tenorMonths}`;

/** Pilih penawaran default: DP terkecil (opsional pada tenor tertentu), fallback OTR. */
const pickOffer = (unit: BrochureCandidate, rule: 'MIN_DP' | 'MAX_TENOR', tenor?: number | null): BrochureItemConfig => {
  const pool = tenor ? unit.offers.filter((o) => o.tenorMonths === tenor) : unit.offers;
  if (!pool.length) return { unitId: unit.id, priceMode: 'OTR' };
  const sorted = [...pool].sort((a, b) => rule === 'MIN_DP'
    ? (a.dpAmount ?? Infinity) - (b.dpAmount ?? Infinity)
    : b.tenorMonths - a.tenorMonths || (a.dpAmount ?? Infinity) - (b.dpAmount ?? Infinity));
  return { unitId: unit.id, priceMode: 'OFFER', offerId: sorted[0].id };
};

export const BrochureModal = ({ open, onClose, initialUnitIds }: { open: boolean; onClose: () => void; initialUnitIds?: string[] }) => {
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>('unit');
  const [filter, setFilter] = useState<UnitFilter>(emptyFilter);
  const [config, setConfig] = useState<BrochureConfig>(defaultBrochureConfig);
  const [shared, setShared] = useState<BrochureShare | null>(null);
  const [bulkRule, setBulkRule] = useState<'MIN_DP' | 'MAX_TENOR' | 'OTR'>('MIN_DP');
  const [bulkTenor, setBulkTenor] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);
  const pageRefs = useRef<(HTMLDivElement | null)[]>([]);
  const set = (patch: Partial<BrochureConfig>) => { setConfig((c) => ({ ...c, ...patch })); setShared(null); };

  const optionsQ = useQuery({ queryKey: ['brochure', 'options'], queryFn: brochureApi.options, enabled: open, staleTime: 60_000 });
  const debouncedFilter = useDebouncedValue(filter, 350);
  const candidatesQ = useQuery({
    queryKey: ['brochure', 'candidates', debouncedFilter, config.includeHold],
    queryFn: () => brochureApi.candidates({ ...debouncedFilter, includeHold: config.includeHold }),
    enabled: open,
    placeholderData: (prev) => prev,
  });
  const candidates = useMemo(() => candidatesQ.data ?? [], [candidatesQ.data]);
  const unitMap = useMemo(() => new Map(candidates.map((c) => [c.id, c])), [candidates]);
  // Simpan data unit terpilih walau tersaring keluar oleh filter berikutnya.
  const [selectedCache, setSelectedCache] = useState<Map<string, BrochureCandidate>>(new Map());
  useEffect(() => {
    if (!candidates.length) return;
    setSelectedCache((prev) => {
      const next = new Map(prev);
      candidates.forEach((c) => { if (config.items.some((i) => i.unitId === c.id)) next.set(c.id, c); });
      return next;
    });
  }, [candidates, config.items]);

  // Pra-pilih unit dari tabel inventori.
  const preselected = useRef(false);
  useEffect(() => {
    if (!open) { preselected.current = false; return; }
    if (preselected.current || !initialUnitIds?.length || !candidates.length) return;
    preselected.current = true;
    const items = initialUnitIds.map((id) => unitMap.get(id)).filter(Boolean).map((u) => pickOffer(u!, 'MIN_DP'));
    if (items.length) set({ items });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, candidates, initialUnitIds]);

  const getUnit = (id: string) => unitMap.get(id) ?? selectedCache.get(id);
  const selectedIds = new Set(config.items.map((i) => i.unitId));
  const isSingle = config.items.length === 1 || config.layoutMode === 'SHOWCASE';

  const toggleUnit = (unit: BrochureCandidate) => {
    if (selectedIds.has(unit.id)) set({ items: config.items.filter((i) => i.unitId !== unit.id) });
    else set({ items: [...config.items, bulkRule === 'OTR' ? { unitId: unit.id, priceMode: 'OTR' } : pickOffer(unit, bulkRule, bulkTenor)] });
  };
  const allVisibleSelected = candidates.length > 0 && candidates.every((c) => selectedIds.has(c.id));
  const toggleAll = () => {
    if (allVisibleSelected) set({ items: config.items.filter((i) => !unitMap.has(i.unitId)) });
    else {
      const add = candidates.filter((c) => !selectedIds.has(c.id)).map((c) => (bulkRule === 'OTR' ? { unitId: c.id, priceMode: 'OTR' as const } : pickOffer(c, bulkRule, bulkTenor)));
      set({ items: [...config.items, ...add] });
    }
  };
  const updateItem = (unitId: string, patch: Partial<BrochureItemConfig>) =>
    set({ items: config.items.map((i) => (i.unitId === unitId ? { ...i, ...patch } : i)) });
  const applyBulk = () => set({
    items: config.items.map((i) => {
      const unit = getUnit(i.unitId);
      if (!unit || bulkRule === 'OTR') return { ...i, priceMode: 'OTR', offerId: null };
      return { ...i, ...pickOffer(unit, bulkRule, bulkTenor), badge: i.badge, offerIds: i.offerIds, imageIds: i.imageIds };
    }),
  });
  const tenorOptions = useMemo(() => [...new Set(candidates.flatMap((c) => c.offers.map((o) => o.tenorMonths)))].sort((a, b) => b - a), [candidates]);

  /* ── Live preview ── */
  const debouncedConfig = useDebouncedValue(config, 500);
  const previewQ = useQuery({
    queryKey: ['brochure', 'preview', debouncedConfig],
    queryFn: () => brochureApi.preview(debouncedConfig),
    enabled: open && debouncedConfig.items.length > 0,
    placeholderData: (prev) => prev,
  });
  const pageCount = previewQ.data && config.items.length ? countBrochurePages(previewQ.data) : 0;

  /* ── Aksi output ── */
  const openPrint = (pdf: boolean) => {
    printStore.saveBrochure(config);
    const params = new URLSearchParams();
    if (pdf) params.set('mode', 'pdf');
    if (shared) params.set('slug', shared.slug);
    window.open(`/cetak/brosur${params.toString() ? `?${params}` : ''}`, '_blank', 'noopener');
  };
  const downloadPng = async () => {
    setExporting(true);
    try { await downloadPagesAsPng(pageRefs.current, config.title || 'brosur'); }
    catch (error) { notifyApiError(error, 'Gagal membuat gambar.'); }
    finally { setExporting(false); }
  };
  const createLink = useMutation({
    mutationFn: () => brochureApi.create(config),
    onSuccess: (data) => { setShared(data); qc.invalidateQueries({ queryKey: ['brochure', 'list'] }); void copyText(brochurePublicUrl(data.slug), 'Link brosur dibuat & disalin'); },
    onError: (error) => notifyApiError(error, 'Gagal membuat link brosur.'),
  });

  const canOutput = config.items.length > 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Cetak Brosur Promo"
      subtitle="Pilih unit, atur tampilan, lalu cetak PDF, unduh gambar, atau bagikan link publik"
      icon={<Megaphone size={18} />}
      size="xl"
      blockWhileMutating={false}
      className="!max-w-[1320px] sm:!max-h-[94vh]"
      footer={(
        <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[12px] font-semibold text-muted">
            {config.items.length} unit dipilih{pageCount ? ` · ${pageCount} halaman` : ''} · hanya Ready Stock{config.includeHold ? ' + Hold' : ''}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={<Eye size={15} />} disabled={!canOutput} onClick={() => openPrint(false)}>Preview Web</Button>
            <Button variant="secondary" icon={<FileDown size={15} />} disabled={!canOutput} onClick={() => openPrint(true)}>PDF</Button>
            <Button variant="secondary" icon={<ImageDown size={15} />} disabled={!canOutput || !previewQ.data} loading={exporting} onClick={downloadPng}>Gambar</Button>
            <Button icon={<Link2 size={15} />} disabled={!canOutput} loading={createLink.isPending} onClick={() => createLink.mutate()}>Buat Link Share</Button>
          </div>
        </div>
      )}
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        {/* ── Kiri: pengaturan ── */}
        <div className="min-w-0 space-y-4">
          <div className="flex gap-1 rounded-2xl bg-surface-soft p-1">
            {([['unit', 'Pilih Unit'], ['tampilan', 'Tampilan'], ['link', 'Link Share']] as [Tab, string][]).map(([key, label]) => (
              <button key={key} type="button" onClick={() => setTab(key)} className={`flex-1 rounded-xl px-3 py-2 text-[13px] font-extrabold ${tab === key ? 'bg-surface text-ink shadow-card' : 'text-muted hover:text-ink'}`}>{label}</button>
            ))}
          </div>

          {shared && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3">
              <p className="text-[11px] font-extrabold uppercase tracking-wide text-emerald-700">Link publik siap dibagikan</p>
              <p className="mt-1 break-all text-[13px] font-bold text-ink">{brochurePublicUrl(shared.slug)}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" icon={<Copy size={13} />} onClick={() => copyText(brochurePublicUrl(shared.slug))}>Salin</Button>
                <Button size="sm" variant="secondary" icon={<FaWhatsapp size={13} />} onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`${config.title}\n${brochurePublicUrl(shared.slug)}`)}`, '_blank', 'noopener')}>WhatsApp</Button>
                <Button size="sm" variant="secondary" icon={<ExternalLink size={13} />} onClick={() => window.open(brochurePublicUrl(shared.slug), '_blank', 'noopener')}>Buka</Button>
              </div>
            </div>
          )}

          {tab === 'unit' && (
            <div className="space-y-4">
              <UnitFilterPanel filter={filter} onChange={setFilter} options={optionsQ.data} />
              <label className="flex items-start gap-2 rounded-xl border border-border px-3 py-2.5 text-[12px] font-semibold text-ink-soft">
                <input type="checkbox" className="mt-0.5 accent-[var(--color-primary)]" checked={config.includeHold} onChange={(e) => set({ includeHold: e.target.checked, items: e.target.checked ? config.items : config.items.filter((i) => getUnit(i.unitId)?.statusUnit !== 'HOLD') })} />
                <span>Sertakan unit <b>Hold</b> (sudah booking). Status unit <u>tidak</u> ditampilkan di brosur.</span>
              </label>

              <div className="rounded-2xl border border-border bg-surface-soft/60 p-3">
                <span className={labelCls}>Skema harga (diterapkan ke unit yang dipilih)</span>
                <div className="flex flex-wrap items-center gap-2">
                  <select className={`${inputCls} !w-auto`} value={bulkRule} onChange={(e) => setBulkRule(e.target.value as typeof bulkRule)}>
                    <option value="MIN_DP">DP terkecil</option>
                    <option value="MAX_TENOR">Tenor terpanjang</option>
                    <option value="OTR">OTR saja</option>
                  </select>
                  {bulkRule !== 'OTR' && (
                    <select className={`${inputCls} !w-auto`} value={bulkTenor ?? ''} onChange={(e) => setBulkTenor(e.target.value ? Number(e.target.value) : null)}>
                      <option value="">Semua tenor</option>
                      {tenorOptions.map((t) => <option key={t} value={t}>Tenor {t} bln</option>)}
                    </select>
                  )}
                  <Button size="sm" variant="secondary" icon={<RefreshCw size={13} />} disabled={!config.items.length} onClick={applyBulk}>Terapkan ke {config.items.length} unit</Button>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-border">
                <div className="flex items-center justify-between border-b border-divider bg-surface-soft px-3 py-2">
                  <label className="flex items-center gap-2 text-[12px] font-extrabold text-ink">
                    <input type="checkbox" className="accent-[var(--color-primary)]" checked={allVisibleSelected} onChange={toggleAll} />
                    Pilih semua ({candidates.length})
                  </label>
                  <span className="text-[11px] font-bold text-muted">{candidatesQ.isFetching ? 'Memuat…' : `${config.items.length} dipilih`}</span>
                </div>
                <div className="max-h-[46vh] divide-y divide-divider overflow-y-auto scrollbar-slim">
                  {candidates.map((unit) => (
                    <UnitRow
                      key={unit.id}
                      unit={unit}
                      item={config.items.find((i) => i.unitId === unit.id)}
                      showcase={isSingle && selectedIds.has(unit.id)}
                      onToggle={() => toggleUnit(unit)}
                      onChange={(patch) => updateItem(unit.id, patch)}
                    />
                  ))}
                  {!candidates.length && !candidatesQ.isFetching && (
                    <p className="px-4 py-10 text-center text-[13px] font-semibold text-muted">Tidak ada unit Ready Stock yang cocok dengan filter.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'tampilan' && <AppearanceTab config={config} set={set} sales={optionsQ.data?.sales ?? []} />}
          {tab === 'link' && <ShareListTab />}
        </div>

        {/* ── Kanan: live preview ── */}
        <div className="min-w-0">
          <div className="sticky top-0 rounded-2xl bg-[#E9E6E2] p-3">
            <div className="mb-2 flex items-center justify-between text-[11px] font-bold text-ink-soft">
              <span>Preview · {sizePreset(config.size).label} ({sizePreset(config.size).hint})</span>
              {previewQ.isFetching && <Loader2 size={14} className="animate-spin" />}
            </div>
            <div className="max-h-[66vh] overflow-y-auto scrollbar-slim">
              {config.items.length && previewQ.data
                ? <ScaledBrochure data={previewQ.data} pageRefs={pageRefs} shareUrl={shared ? brochurePublicUrl(shared.slug) : undefined} />
                : (
                  <div className="flex h-72 flex-col items-center justify-center gap-2 text-center text-[13px] font-semibold text-muted">
                    <Car size={28} />Centang unit di sebelah kiri untuk melihat preview brosur.
                    <span className="text-[11px]">1 unit → mode showcase (multi foto) · banyak unit → grid</span>
                  </div>
                )}
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};

/* ───────── Baris unit ───────── */

const UnitRow = ({ unit, item, showcase, onToggle, onChange }: { unit: BrochureCandidate; item?: BrochureItemConfig; showcase: boolean; onToggle: () => void; onChange: (patch: Partial<BrochureItemConfig>) => void }) => {
  const selected = !!item;
  const thumb = cmsImageUrl('unit', unit.imageFilename);
  const schemeValue = !item ? '' : item.priceMode === 'OFFER' ? item.offerId ?? '' : item.priceMode;
  const toggleList = (list: string[] | undefined, id: string) => (list?.includes(id) ? list.filter((x) => x !== id) : [...(list ?? []), id]);

  return (
    <div className={`px-3 py-2.5 ${selected ? 'bg-primary-light/40' : ''}`}>
      <div className="flex items-center gap-3">
        <input type="checkbox" className="h-4 w-4 shrink-0 accent-[var(--color-primary)]" checked={selected} onChange={onToggle} />
        <button type="button" onClick={onToggle} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-surface-soft">
            {thumb ? <img src={thumb} alt="" className="h-full w-full object-cover" /> : <Car size={18} className="m-3 text-muted" />}
          </div>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-extrabold uppercase text-ink">{unit.name}</p>
            <p className="truncate text-[11px] font-semibold text-muted">
              {unit.platNomor} · {unit.tahun} · {unit.transmisi === 'AUTOMATIC' ? 'AT' : 'MT'}{unit.investor ? ` · ${unit.investor.name}` : ''}
              {unit.statusUnit === 'HOLD' && <span className="ml-1 rounded bg-amber-100 px-1 text-amber-700">Hold</span>}
            </p>
          </div>
        </button>
        <span className="shrink-0 text-[12px] font-extrabold text-ink">{unit.otrPrice != null ? formatCurrency(unit.otrPrice, { compact: true }) : '—'}</span>
      </div>

      {selected && item && (
        <div className="mt-2 space-y-2 pl-7">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto]">
            <select
              className={inputCls}
              value={schemeValue}
              onChange={(e) => {
                const v = e.target.value;
                if (v === 'OTR') onChange({ priceMode: 'OTR', offerId: null });
                else if (v === 'CUSTOM') onChange({ priceMode: 'CUSTOM', offerId: null, custom: item.custom ?? { dpAmount: null, installmentAmount: null, tenorMonths: 59 } });
                else onChange({ priceMode: 'OFFER', offerId: v });
              }}
            >
              <option value="OTR">OTR saja (tanpa DP/angsuran)</option>
              {unit.offers.map((o) => <option key={o.id} value={o.id}>{offerLabel(o)}</option>)}
              <option value="CUSTOM">Isi manual (promo khusus)…</option>
            </select>
            <select className={`${inputCls} sm:!w-36`} value={item.badge ?? ''} onChange={(e) => onChange({ badge: e.target.value || null })}>
              {BADGES.map((b) => <option key={b} value={b}>{b || 'Tanpa label'}</option>)}
            </select>
          </div>
          {item.priceMode === 'CUSTOM' && (
            <div className="grid grid-cols-3 gap-2">
              <MoneyInput value={item.custom?.dpAmount} onChange={(v) => onChange({ custom: { ...item.custom!, dpAmount: v } })} placeholder="DP" />
              <MoneyInput value={item.custom?.installmentAmount} onChange={(v) => onChange({ custom: { ...item.custom!, installmentAmount: v } })} placeholder="Angsuran" />
              <input type="number" className={inputCls} placeholder="Tenor" value={item.custom?.tenorMonths ?? ''} onChange={(e) => onChange({ custom: { ...item.custom!, tenorMonths: e.target.value ? Number(e.target.value) : null } })} />
            </div>
          )}
          {!unit.offers.length && item.priceMode !== 'CUSTOM' && <p className="text-[11px] font-semibold text-muted">Unit ini belum punya penawaran leasing — tampil harga OTR atau isi manual.</p>}

          {showcase && (
            <div className="space-y-2 rounded-xl border border-dashed border-primary/40 bg-surface p-2.5">
              <p className="text-[11px] font-extrabold uppercase tracking-wide text-primary">Mode showcase · 1 unit</p>
              {unit.images.length > 0 && (
                <div>
                  <span className={labelCls}>Foto ditampilkan (urutan klik = urutan, foto pertama = utama)</span>
                  <div className="flex flex-wrap gap-2">
                    {unit.images.map((img) => {
                      const order = item.imageIds?.indexOf(img.id) ?? -1;
                      const active = !item.imageIds?.length || order >= 0;
                      return (
                        <button key={img.id} type="button" onClick={() => onChange({ imageIds: toggleList(item.imageIds?.length ? item.imageIds : [], img.id) })} className={`relative h-14 w-14 overflow-hidden rounded-lg border-2 ${active ? 'border-primary' : 'border-transparent opacity-50'}`}>
                          <img src={cmsImageUrl('unit', img.filename) ?? ''} alt="" className="h-full w-full object-cover" />
                          {order >= 0 && <span className="absolute right-0.5 top-0.5 rounded bg-primary px-1 text-[10px] font-extrabold text-white">{order + 1}</span>}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-1 text-[11px] text-muted">{item.imageIds?.length ? `${item.imageIds.length} foto dipilih` : 'Semua foto (maks 8) ditampilkan'}</p>
                </div>
              )}
              {unit.offers.length > 1 && (
                <div>
                  <span className={labelCls}>Skema kredit tambahan (tabel)</span>
                  <div className="space-y-1">
                    {unit.offers.map((o) => (
                      <label key={o.id} className="flex items-center gap-2 text-[12px] font-semibold text-ink-soft">
                        <input type="checkbox" className="accent-[var(--color-primary)]" checked={item.offerIds?.includes(o.id) ?? false} onChange={() => onChange({ offerIds: toggleList(item.offerIds, o.id) })} />
                        {offerLabel(o)}
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/* ───────── Tab tampilan ───────── */

const AppearanceTab = ({ config, set, sales }: { config: BrochureConfig; set: (p: Partial<BrochureConfig>) => void; sales: { id: string; name: string; phone: string | null; branchName: string | null }[] }) => {
  const toggleShow = (key: keyof BrochureConfig['show']) => set({ show: { ...config.show, [key]: !config.show[key] } });
  return (
    <div className="space-y-5">
      <div>
        <span className={labelCls}>Ukuran</span>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {SIZE_PRESETS.map((p) => {
            const active = config.size === p.value;
            const ratio = p.height / p.width;
            return (
              <button key={p.value} type="button" onClick={() => set({ size: p.value, columns: p.defaultColumns })} className={`flex items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left ${active ? 'border-ink bg-ink text-white' : 'border-border hover:border-primary'}`}>
                <span className={`shrink-0 rounded-[3px] border-2 ${active ? 'border-white' : 'border-ink-soft'}`} style={{ width: ratio > 1 ? 14 : 22, height: ratio > 1 ? 14 * ratio : 22 * ratio }} />
                <span className="min-w-0"><span className="block truncate text-[12px] font-extrabold">{p.label}</span><span className={`block truncate text-[10px] font-semibold ${active ? 'text-white/70' : 'text-muted'}`}>{p.hint}</span></span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <span className={labelCls}>Layout</span>
          <div className="flex flex-wrap gap-1.5">
            {([['AUTO', 'Otomatis'], ['GRID', 'Grid (1 foto/unit)'], ['SHOWCASE', 'Showcase (multi foto)']] as const).map(([v, l]) => (
              <Chip key={v} active={config.layoutMode === v} onClick={() => set({ layoutMode: v })}>{l}</Chip>
            ))}
          </div>
          <p className="mt-1 text-[11px] text-muted">Otomatis: 1 unit → showcase, banyak unit → grid. Showcase = 1 halaman per unit.</p>
        </div>
        <div>
          <span className={labelCls}>Tema</span>
          <div className="flex flex-wrap items-center gap-1.5">
            <Chip active={config.theme === 'DARK'} onClick={() => set({ theme: 'DARK' })}>Hitam elegan</Chip>
            <Chip active={config.theme === 'LIGHT'} onClick={() => set({ theme: 'LIGHT' })}>Terang</Chip>
            <label className="ml-1 flex items-center gap-1.5 text-[12px] font-bold text-ink-soft">
              <Palette size={14} />
              <input type="color" className="h-7 w-9 cursor-pointer rounded border border-border" value={config.accentColor || '#E8732C'} onChange={(e) => set({ accentColor: e.target.value })} />
              {config.accentColor && <button type="button" className="text-[11px] text-primary" onClick={() => set({ accentColor: null })}>Reset</button>}
            </label>
          </div>
        </div>
      </div>

      {config.layoutMode !== 'SHOWCASE' && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <span className={labelCls}>Kolom</span>
            <div className="flex gap-1.5">{[1, 2, 3, 4, 5, 6].map((n) => <Chip key={n} active={config.columns === n} onClick={() => set({ columns: n })}>{n}</Chip>)}</div>
          </div>
          <div>
            <span className={labelCls}>Ukuran kartu · {Math.round(config.scale * 100)}%</span>
            <input type="range" min={0.6} max={1.6} step={0.05} value={config.scale} onChange={(e) => set({ scale: Number(e.target.value) })} className="w-full accent-[var(--color-primary)]" />
            <p className="text-[11px] text-muted">Kecil = muat lebih banyak unit per halaman.</p>
          </div>
          <label className="flex items-center gap-2 text-[12px] font-bold text-ink-soft sm:col-span-2">
            <input type="checkbox" className="accent-[var(--color-primary)]" checked={config.featured} onChange={(e) => set({ featured: e.target.checked })} />
            Tampilkan unit pertama sebagai <b>unit unggulan</b> (besar, melintang)
          </label>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block sm:col-span-2"><span className={labelCls}>Judul</span><input className={inputCls} maxLength={80} value={config.title} onChange={(e) => set({ title: e.target.value })} placeholder="Promo Akhir Tahun" /></label>
        <label className="block sm:col-span-2"><span className={labelCls}>Subjudul</span><input className={inputCls} maxLength={140} value={config.subtitle} onChange={(e) => set({ subtitle: e.target.value })} placeholder="Unit siap pakai · surat lengkap · bisa kredit" /></label>
        <label className="block"><span className={labelCls}>Highlight</span><input className={inputCls} maxLength={60} value={config.highlight} onChange={(e) => set({ highlight: e.target.value })} placeholder={config.autoHighlight ? 'Otomatis: DP mulai …' : 'mis. Cicilan ringan'} /></label>
        <label className="flex items-end gap-2 pb-2 text-[12px] font-bold text-ink-soft"><input type="checkbox" className="accent-[var(--color-primary)]" checked={config.autoHighlight} onChange={(e) => set({ autoHighlight: e.target.checked })} />Highlight otomatis "DP mulai X" bila kosong</label>
      </div>

      <div>
        <span className={labelCls}>Tampilkan</span>
        <div className="flex flex-wrap gap-1.5">
          {([['otr', 'Harga OTR'], ['dp', 'DP'], ['installment', 'Angsuran'], ['km', 'Kilometer'], ['color', 'Warna'], ['leasing', 'Nama leasing'], ['qr', 'QR code'], ['address', 'Alamat'], ['social', 'Sosial media']] as [keyof BrochureConfig['show'], string][]).map(([k, l]) => (
            <Chip key={k} active={config.show[k]} onClick={() => toggleShow(k)}>{config.show[k] && <Check size={11} className="mr-1 inline" />}{l}</Chip>
          ))}
        </div>
      </div>

      <div>
        <span className={labelCls}>Nomor sales di brosur ({config.salesIds.length} dipilih)</span>
        <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-border p-2 scrollbar-slim">
          <label className="flex items-center gap-2 rounded-lg px-2 py-1 text-[12px] font-bold text-ink-soft">
            <input type="radio" checked={!config.salesIds.length} onChange={() => set({ salesIds: [] })} className="accent-[var(--color-primary)]" />Tidak menampilkan nomor sales
          </label>
          {sales.map((s) => (
            <label key={s.id} className={`flex items-center gap-2 rounded-lg px-2 py-1 text-[12px] font-semibold ${s.phone ? 'text-ink' : 'text-muted'}`}>
              <input type="checkbox" disabled={!s.phone} className="accent-[var(--color-primary)]" checked={config.salesIds.includes(s.id)} onChange={() => set({ salesIds: config.salesIds.includes(s.id) ? config.salesIds.filter((x) => x !== s.id) : [...config.salesIds, s.id].slice(0, 8) })} />
              <span className="font-bold">{s.name}</span>
              <span className="text-muted">{s.phone || 'belum ada nomor HP'}{s.branchName ? ` · ${s.branchName}` : ''}</span>
            </label>
          ))}
        </div>
      </div>

      <label className="block"><span className={labelCls}>Catatan kaki</span><textarea className={`${inputCls} min-h-16`} maxLength={240} value={config.footerNote} onChange={(e) => set({ footerNote: e.target.value })} /></label>
    </div>
  );
};

/* ───────── Tab daftar link ───────── */

const ShareListTab = () => {
  const qc = useQueryClient();
  const listQ = useQuery({ queryKey: ['brochure', 'list'], queryFn: () => brochureApi.list({ limit: 30 }) });
  const toggle = useMutation({
    mutationFn: (row: BrochureShare) => (row.isActive ? brochureApi.disable(row.id) : brochureApi.update(row.id, { isActive: true })),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['brochure', 'list'] }),
    onError: (error) => notifyApiError(error),
  });
  const rows = listQ.data?.data ?? [];
  if (listQ.isLoading) return <p className="py-8 text-center text-[13px] text-muted">Memuat…</p>;
  if (!rows.length) return <p className="py-8 text-center text-[13px] font-semibold text-muted">Belum ada link brosur. Klik "Buat Link Share" untuk membuat link publik.</p>;
  return (
    <div className="space-y-2">
      <p className="text-[11px] font-semibold text-muted">Link menampilkan data unit terkini: unit yang sudah terjual otomatis hilang dari brosur.</p>
      {rows.map((row) => {
        const url = brochurePublicUrl(row.slug);
        return (
          <div key={row.id} className={`rounded-xl border border-border p-3 ${row.isActive ? '' : 'opacity-60'}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-extrabold text-ink">{row.title}</p>
                <p className="text-[11px] font-semibold text-muted">{row.itemCount} unit · {formatNumber(row.viewCount)}x dilihat · {formatDate(row.createdAt)}{row.createdBy ? ` · ${row.createdBy.name}` : ''}</p>
                <p className="truncate text-[11px] font-bold text-primary">{url}</p>
              </div>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${row.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-zinc-100 text-zinc-500'}`}>{row.isActive ? 'Aktif' : 'Nonaktif'}</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Button size="sm" variant="secondary" icon={<Copy size={12} />} onClick={() => copyText(url)}>Salin</Button>
              <Button size="sm" variant="secondary" icon={<FaWhatsapp size={12} />} onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`${row.title}\n${url}`)}`, '_blank', 'noopener')}>WA</Button>
              <Button size="sm" variant="secondary" icon={<ExternalLink size={12} />} onClick={() => window.open(url, '_blank', 'noopener')}>Buka</Button>
              <Button size="sm" variant="ghost" icon={<Power size={12} />} loading={toggle.isPending && toggle.variables?.id === row.id} onClick={() => toggle.mutate(row)}>{row.isActive ? 'Nonaktifkan' : 'Aktifkan'}</Button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
