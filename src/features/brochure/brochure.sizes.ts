import type { BrochureSize } from './brochure.types';

export interface SizePreset {
  value: BrochureSize;
  label: string;
  hint: string;
  width: number;   // px (CSS px @96dpi untuk kertas, px asli untuk sosmed)
  height: number;
  /** Nilai CSS @page size untuk cetak/PDF. */
  page: string;
  defaultColumns: number;
}

export const SIZE_PRESETS: SizePreset[] = [
  { value: 'A4_PORTRAIT', label: 'A4 Portrait', hint: 'Cetak kertas / PDF', width: 794, height: 1123, page: 'A4 portrait', defaultColumns: 2 },
  { value: 'A4_LANDSCAPE', label: 'A4 Landscape', hint: 'Cetak kertas / PDF', width: 1123, height: 794, page: 'A4 landscape', defaultColumns: 3 },
  { value: 'F4_PORTRAIT', label: 'F4 / Folio', hint: '21,5 × 33 cm', width: 813, height: 1247, page: '215mm 330mm', defaultColumns: 2 },
  { value: 'IG_FEED', label: 'Instagram Feed', hint: '1080 × 1350 (4:5)', width: 1080, height: 1350, page: '1080px 1350px', defaultColumns: 2 },
  { value: 'IG_SQUARE', label: 'Feed Kotak', hint: '1080 × 1080 (IG/FB)', width: 1080, height: 1080, page: '1080px 1080px', defaultColumns: 2 },
  { value: 'STORY', label: 'Story / TikTok / Reels', hint: '1080 × 1920 (9:16, status WA)', width: 1080, height: 1920, page: '1080px 1920px', defaultColumns: 2 },
  { value: 'WIDE', label: 'Banner Lebar', hint: '1920 × 1080 (16:9, layar/TV)', width: 1920, height: 1080, page: '1920px 1080px', defaultColumns: 4 },
];

export const sizePreset = (size: BrochureSize) => SIZE_PRESETS.find((s) => s.value === size) ?? SIZE_PRESETS[0];
