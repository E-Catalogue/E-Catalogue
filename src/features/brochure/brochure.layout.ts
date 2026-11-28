import { sizePreset } from './brochure.sizes';
import type { ResolvedBrochure, ResolvedBrochureItem } from './brochure.types';

/** "AYLA X 2021" → "AYLA X MT 2021": lengkapi transmisi & tahun bila belum ada di nama. */
export const brochureUnitTitle = (item: Pick<ResolvedBrochureItem, 'name' | 'transmisi' | 'tahun'>) => {
  let title = item.name.trim().toUpperCase();
  if (!/\b(MT|AT|CVT|AMT|DCT|MANUAL|AUTOMATIC|MATIC)\b/.test(title)) title += item.transmisi === 'AUTOMATIC' ? ' AT' : ' MT';
  if (!title.includes(String(item.tahun))) title += ` ${item.tahun}`;
  return title;
};

export const waLink = (phone: string) => `https://wa.me/${phone.replace(/\D/g, '').replace(/^0/, '62')}`;

export interface BrochureLayoutMetrics {
  width: number;
  height: number;
  u: number;
  s: number;
  pad: number;
  headerH: number;
  footerH: number;
  gap: number;
  cardH: number;
  columns: number;
  rows: number;
  perPage: number;
  featured: boolean;
  showcase: boolean;
}

export const computeLayout = (data: ResolvedBrochure): BrochureLayoutMetrics => {
  const preset = sizePreset(data.layout.size);
  const { width, height } = preset;
  const u = width / 794; // satuan dasar relatif terhadap lebar A4
  const s = data.layout.scale || 1;
  const pad = 24 * u;
  const hasFooter = data.sales.length > 0 || data.show.address || data.show.qr || data.show.social || !!data.footerNote;
  const headerH = (data.subtitle ? 158 : 140) * u;
  const footerH = hasFooter ? (data.footerNote ? 112 : 98) * u : 26 * u;
  const gap = 9 * u * s;
  const cardH = 100 * u * s;
  const columns = Math.max(1, Math.min(6, data.layout.columns || preset.defaultColumns));
  const usable = height - headerH - footerH - pad * 0.9;
  const rows = Math.max(1, Math.floor((usable + gap) / (cardH + gap)));
  // Rentangkan kartu agar grid memenuhi halaman (maks +18% supaya proporsi tetap).
  const stretched = Math.min(cardH * 1.18, (usable - gap * (rows - 1)) / rows);
  const showcase = data.layout.mode === 'SHOWCASE';
  // Unit unggulan memakan 2 baris penuh → hanya bila halaman cukup tinggi.
  const featured = !showcase && data.layout.featured && rows >= 3 && data.items.length > 1;
  return { width, height, u, s, pad, headerH, footerH, gap, cardH: stretched, columns, rows, perPage: rows * columns, featured, showcase };
};

/** Bagi item ke halaman. Showcase: 1 unit per halaman. Featured: halaman 1 berkurang 2 baris - 1. */
export const paginateItems = (items: ResolvedBrochureItem[], m: BrochureLayoutMetrics): ResolvedBrochureItem[][] => {
  if (!items.length) return [[]];
  if (m.showcase) return items.map((item) => [item]);
  const pages: ResolvedBrochureItem[][] = [];
  let index = 0;
  let first = true;
  while (index < items.length) {
    const capacity = first && m.featured ? m.perPage - m.columns * 2 + 1 : m.perPage;
    pages.push(items.slice(index, index + Math.max(1, capacity)));
    index += Math.max(1, capacity);
    first = false;
  }
  return pages;
};

/** Hitung jumlah halaman (untuk info di modal). */
export const countBrochurePages = (data: ResolvedBrochure) => paginateItems(data.items, computeLayout(data)).length;

