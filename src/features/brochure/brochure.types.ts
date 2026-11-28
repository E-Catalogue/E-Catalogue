import type { StatusUnit, Transmisi } from '@/features/units/unit.types';

export type BrochureSize = 'A4_PORTRAIT' | 'A4_LANDSCAPE' | 'F4_PORTRAIT' | 'IG_FEED' | 'IG_SQUARE' | 'STORY' | 'WIDE';
export type PriceMode = 'OFFER' | 'CUSTOM' | 'OTR';
export type BrochureTheme = 'LIGHT' | 'DARK';
export type BrochureLayoutMode = 'AUTO' | 'GRID' | 'SHOWCASE';

export interface UnitFilter {
  search?: string;
  merekIds: string[];
  tahunMin?: number | null;
  tahunMax?: number | null;
  transmisi?: Transmisi | '' | null;
  investorIds: string[];
  otrMin?: number | null;
  otrMax?: number | null;
  statusUnits: StatusUnit[];
  unitIds: string[];
  dateField?: 'PURCHASE' | 'READY' | 'SOLD' | '' | null;
  dateFrom?: string | null;
  dateTo?: string | null;
}

export const emptyFilter = (): UnitFilter => ({
  search: '', merekIds: [], tahunMin: null, tahunMax: null, transmisi: '', investorIds: [],
  otrMin: null, otrMax: null, statusUnits: [], unitIds: [], dateField: '', dateFrom: null, dateTo: null,
});

export interface BrochureOptions {
  brands: { id: string; name: string }[];
  investors: { id: string; name: string; code: string }[];
  ranges: { tahunMin: number | null; tahunMax: number | null; otrMin: number | null; otrMax: number | null };
  sales: { id: string; name: string; phone: string | null; role: string | null; branchName: string | null }[];
}

export interface LeasingOfferOption {
  id: string;
  leasingId: string;
  leasingName: string | null;
  tenorMonths: number;
  dpAmount: number | null;
  installmentAmount: number | null;
}

export interface BrochureCandidate {
  id: string;
  name: string;
  statusUnit: StatusUnit;
  merek: { id: string; name: string } | null;
  tipe: { id: string; name: string } | null;
  branch: { id: string; nama: string; code: string } | null;
  tahun: number;
  warna: string;
  transmisi: Transmisi;
  kilometer: number;
  platNomor: string;
  otrPrice: number | null;
  imageFilename: string | null;
  investor: { id: string; name: string; code: string } | null;
  images: { id: string; filename: string }[];
  offers: LeasingOfferOption[];
}

export interface BrochureItemConfig {
  unitId: string;
  priceMode: PriceMode;
  offerId?: string | null;
  custom?: { dpAmount: number | null; installmentAmount: number | null; tenorMonths: number | null } | null;
  badge?: string | null;
  /** Mode showcase: skema harga tambahan & foto pilihan. */
  offerIds?: string[];
  imageIds?: string[];
}

export interface BrochureShow {
  otr: boolean;
  dp: boolean;
  installment: boolean;
  km: boolean;
  color: boolean;
  leasing: boolean;
  qr: boolean;
  address: boolean;
  social: boolean;
}

export interface BrochureConfig {
  title: string;
  subtitle: string;
  highlight: string;
  autoHighlight: boolean;
  size: BrochureSize;
  columns: number;
  scale: number;
  theme: BrochureTheme;
  layoutMode: BrochureLayoutMode;
  featured: boolean;
  accentColor: string | null;
  includeHold: boolean;
  show: BrochureShow;
  salesIds: string[];
  footerNote: string;
  items: BrochureItemConfig[];
}

export interface ResolvedBrochureItem {
  id: string;
  name: string;
  merek: string | null;
  tipe: string | null;
  variant: string | null;
  tahun: number;
  transmisi: Transmisi;
  kilometer: number;
  warna: string;
  bahanBakar: string | null;
  imageFilename: string | null;
  images: string[];
  deskripsi: string | null;
  otrPrice: number | null;
  badge: string | null;
  offers: LeasingOfferOption[];
  price: { mode: PriceMode; dpAmount: number | null; installmentAmount: number | null; tenorMonths: number | null; leasingName: string | null };
}

export interface ResolvedBrochure {
  slug?: string;
  title: string;
  subtitle: string;
  highlight: string;
  footerNote: string;
  layout: { size: BrochureSize; columns: number; scale: number; theme: BrochureTheme; mode: 'GRID' | 'SHOWCASE'; featured: boolean; accentColor: string | null };
  show: BrochureShow;
  items: ResolvedBrochureItem[];
  unavailableCount: number;
  sales: { id: string; name: string; phone: string }[];
  branch: { id: string; name: string; address: string; phone: string } | null;
  site: {
    companyName: string;
    tagline: string;
    logoFilename: string | null;
    primaryColor: string | null;
    whatsappNumber: string | null;
    phone: string | null;
    address: string | null;
    email: string | null;
    social: { instagram: string | null; facebook: string | null; tiktok: string | null; website: string | null };
  };
  generatedAt: string;
}

export interface BrochureShare {
  id: string;
  slug: string;
  title: string;
  isActive: boolean;
  viewCount: number;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
  itemCount: number;
  config: BrochureConfig;
  branch: { id: string; nama: string } | null;
  createdBy: { id: string; name: string } | null;
}

/* ── Report stok ── */
export type ReportSort = 'NAME' | 'TAHUN' | 'OTR' | 'STOCK_AGE' | 'PURCHASE_DATE' | 'SOLD_DATE';
export interface ReportFilter extends UnitFilter { sortBy: ReportSort }

export interface ReportCandidate {
  id: string;
  name: string;
  statusUnit: StatusUnit;
  platNomor: string;
  tahun: number;
  transmisi: Transmisi;
  otrPrice: number | null;
  merek: { id: string; name: string } | null;
  tipe: { id: string; name: string } | null;
  investor: { id: string; name: string; code: string } | null;
}

export interface UnitReportRow {
  id: string;
  name: string;
  merek: string | null;
  tipe: string | null;
  variant: string | null;
  platNomor: string;
  tahun: number;
  kilometer: number;
  warna: string;
  transmisi: Transmisi;
  bahanBakar: string | null;
  branch: { id: string; nama: string; code: string } | null;
  investor: { id: string; name: string; code: string } | null;
  fundingLabel: string;
  statusUnit: StatusUnit;
  isPublished: boolean;
  tanggalPembelian: string;
  readyStockAt: string | null;
  soldAt: string | null;
  stockAgeDays: number | null;
  purchaseCost: number | null;
  hpp: number | null;
  totalCost: number | null;
  targetPrice: number | null;
  otrPrice: number | null;
  soldPrice: number | null;
}

export interface UnitReport {
  generatedAt: string;
  includeCost: boolean;
  filters: ReportFilter;
  summary: {
    totalUnits: number;
    byStatus: Record<StatusUnit, number>;
    stockUnits: number;
    soldUnits: number;
    stockOtrValue: number;
    stockCostValue: number | null;
    soldValue: number;
    avgStockAgeDays: number | null;
  };
  rows: UnitReportRow[];
}
