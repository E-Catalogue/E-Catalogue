import type { ReactNode } from 'react';
import { Search } from 'lucide-react';
import { formatNumber } from '@/core/utils/format';
import type { StatusUnit } from '@/features/units/unit.types';
import type { BrochureOptions, UnitFilter } from './brochure.types';

export const inputCls = 'w-full rounded-xl border border-border bg-surface px-3 py-2 text-[13px] font-semibold text-ink outline-none focus:border-primary';
export const labelCls = 'mb-1.5 block text-[11px] font-extrabold uppercase tracking-wide text-muted';

export const Chip = ({ active, onClick, children, disabled }: { active: boolean; onClick: () => void; children: ReactNode; disabled?: boolean }) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onClick}
    className={`rounded-full border px-3 py-1 text-[12px] font-bold transition-colors disabled:opacity-40 ${active ? 'border-ink bg-ink text-white' : 'border-border bg-surface text-ink-soft hover:border-primary hover:text-primary'}`}
  >
    {children}
  </button>
);

/** Input rupiah: tampil berformat ribuan, nilai number | null. */
export const MoneyInput = ({ value, onChange, placeholder, className = '' }: { value: number | null | undefined; onChange: (v: number | null) => void; placeholder?: string; className?: string }) => (
  <input
    inputMode="numeric"
    className={`${inputCls} ${className}`}
    placeholder={placeholder}
    value={value != null ? formatNumber(value) : ''}
    onChange={(e) => {
      const digits = e.target.value.replace(/\D/g, '');
      onChange(digits ? Number(digits) : null);
    }}
  />
);

const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

const STATUS_OPTIONS: { value: StatusUnit; label: string }[] = [
  { value: 'READY_STOCK', label: 'Ready Stock' },
  { value: 'HOLD', label: 'Hold' },
  { value: 'INVENTORY', label: 'Inventory' },
  { value: 'SOLD', label: 'Terjual' },
];

interface Props {
  filter: UnitFilter;
  onChange: (next: UnitFilter) => void;
  options?: BrochureOptions;
  showStatus?: boolean;
  showDate?: boolean;
}

/** Filter unit bersama: merek, tahun, transmisi, investor, rentang OTR (+ status & tanggal untuk report). */
export const UnitFilterPanel = ({ filter, onChange, options, showStatus, showDate }: Props) => {
  const set = (patch: Partial<UnitFilter>) => onChange({ ...filter, ...patch });
  return (
    <div className="space-y-4">
      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input className={`${inputCls} pl-9`} placeholder="Cari nama unit, plat nomor, merek…" value={filter.search ?? ''} onChange={(e) => set({ search: e.target.value })} />
      </div>

      {showStatus && (
        <div>
          <span className={labelCls}>Status unit</span>
          <div className="flex flex-wrap gap-1.5">
            <Chip active={!filter.statusUnits.length} onClick={() => set({ statusUnits: [] })}>Semua</Chip>
            {STATUS_OPTIONS.map((s) => <Chip key={s.value} active={filter.statusUnits.includes(s.value)} onClick={() => set({ statusUnits: toggle(filter.statusUnits, s.value) })}>{s.label}</Chip>)}
          </div>
        </div>
      )}

      {!!options?.brands.length && (
        <div>
          <span className={labelCls}>Merek</span>
          <div className="flex flex-wrap gap-1.5">
            <Chip active={!filter.merekIds.length} onClick={() => set({ merekIds: [] })}>Semua</Chip>
            {options.brands.map((b) => <Chip key={b.id} active={filter.merekIds.includes(b.id)} onClick={() => set({ merekIds: toggle(filter.merekIds, b.id) })}>{b.name}</Chip>)}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <label className="block"><span className={labelCls}>Tahun dari</span>
          <input type="number" className={inputCls} placeholder={String(options?.ranges.tahunMin ?? '')} value={filter.tahunMin ?? ''} onChange={(e) => set({ tahunMin: e.target.value ? Number(e.target.value) : null })} />
        </label>
        <label className="block"><span className={labelCls}>Tahun s/d</span>
          <input type="number" className={inputCls} placeholder={String(options?.ranges.tahunMax ?? '')} value={filter.tahunMax ?? ''} onChange={(e) => set({ tahunMax: e.target.value ? Number(e.target.value) : null })} />
        </label>
        <label className="col-span-2 block"><span className={labelCls}>Transmisi</span>
          <div className="flex gap-1.5">
            {[{ v: '', l: 'Semua' }, { v: 'MANUAL', l: 'Manual' }, { v: 'AUTOMATIC', l: 'Automatic' }].map((t) => (
              <Chip key={t.v} active={(filter.transmisi ?? '') === t.v} onClick={() => set({ transmisi: t.v as UnitFilter['transmisi'] })}>{t.l}</Chip>
            ))}
          </div>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="block"><span className={labelCls}>OTR minimal</span><MoneyInput value={filter.otrMin} onChange={(v) => set({ otrMin: v })} placeholder="Rp 0" /></label>
        <label className="block"><span className={labelCls}>OTR maksimal</span><MoneyInput value={filter.otrMax} onChange={(v) => set({ otrMax: v })} placeholder={options?.ranges.otrMax ? `Rp ${formatNumber(options.ranges.otrMax)}` : 'Tanpa batas'} /></label>
      </div>

      {!!options?.investors.length && (
        <div>
          <span className={labelCls}>Investor</span>
          <div className="flex flex-wrap gap-1.5">
            <Chip active={!filter.investorIds.length} onClick={() => set({ investorIds: [] })}>Semua</Chip>
            {options.investors.map((i) => <Chip key={i.id} active={filter.investorIds.includes(i.id)} onClick={() => set({ investorIds: toggle(filter.investorIds, i.id) })}>{i.name}</Chip>)}
          </div>
        </div>
      )}

      {showDate && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="block"><span className={labelCls}>Filter tanggal</span>
            <select className={inputCls} value={filter.dateField ?? ''} onChange={(e) => set({ dateField: e.target.value as UnitFilter['dateField'] })}>
              <option value="">Tanpa filter tanggal</option>
              <option value="PURCHASE">Tanggal beli</option>
              <option value="READY">Tanggal ready stock</option>
              <option value="SOLD">Tanggal terjual</option>
            </select>
          </label>
          <label className="block"><span className={labelCls}>Dari</span><input type="date" disabled={!filter.dateField} className={inputCls} value={filter.dateFrom ?? ''} onChange={(e) => set({ dateFrom: e.target.value || null })} /></label>
          <label className="block"><span className={labelCls}>Sampai</span><input type="date" disabled={!filter.dateField} className={inputCls} value={filter.dateTo ?? ''} onChange={(e) => set({ dateTo: e.target.value || null })} /></label>
        </div>
      )}
    </div>
  );
};
