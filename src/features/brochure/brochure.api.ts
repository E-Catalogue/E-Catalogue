import { apiClient } from '@/core/api/client';
import type { ApiResponse } from '@/core/api/types';
import type {
  BrochureCandidate, BrochureConfig, BrochureOptions, BrochureShare, ReportCandidate, ReportFilter,
  ResolvedBrochure, UnitFilter, UnitReport,
} from './brochure.types';

/** Bersihkan nilai kosong supaya lolos validasi Joi (string kosong → null). */
export const cleanFilter = <T extends UnitFilter>(filter: T): T => {
  const out: Record<string, unknown> = {};
  Object.entries(filter).forEach(([key, value]) => {
    if (value === '' || value === undefined) out[key] = null;
    else out[key] = value;
  });
  // Hindari error validasi Joi saat user baru mengetik sebagian angka tahun (mis. "20").
  if (typeof out.tahunMin === 'number' && (out.tahunMin < 1950 || out.tahunMin > 2100)) out.tahunMin = null;
  if (typeof out.tahunMax === 'number' && (out.tahunMax < 1950 || out.tahunMax > 2100)) out.tahunMax = null;
  if (!out.search) delete out.search;
  return out as T;
};

export const brochureApi = {
  options: async () => (await apiClient.get<ApiResponse<BrochureOptions>>('/brochures/options')).data.data,
  candidates: async (filter: UnitFilter & { includeHold: boolean }) =>
    (await apiClient.post<ApiResponse<BrochureCandidate[]>>('/brochures/candidates', cleanFilter(filter))).data.data,
  preview: async (config: BrochureConfig) =>
    (await apiClient.post<ApiResponse<ResolvedBrochure>>('/brochures/preview', { config })).data.data,
  list: async (params?: { page?: number; limit?: number; search?: string }) =>
    (await apiClient.get<ApiResponse<BrochureShare[]>>('/brochures', { params })).data,
  create: async (config: BrochureConfig) =>
    (await apiClient.post<ApiResponse<BrochureShare>>('/brochures', { config })).data.data,
  update: async (id: string, body: { config?: BrochureConfig; isActive?: boolean }) =>
    (await apiClient.put<ApiResponse<BrochureShare>>(`/brochures/${id}`, body)).data.data,
  disable: async (id: string) => (await apiClient.delete<ApiResponse<BrochureShare>>(`/brochures/${id}`)).data.data,
  getPublic: async (slug: string) =>
    (await apiClient.get<ApiResponse<ResolvedBrochure>>(`/public/brochures/${encodeURIComponent(slug)}`)).data.data,
};

export const unitReportApi = {
  candidates: async (filter: ReportFilter) =>
    (await apiClient.post<ApiResponse<ReportCandidate[]>>('/unit-reports/candidates', cleanFilter(filter))).data.data,
  data: async (filter: ReportFilter) =>
    (await apiClient.post<ApiResponse<UnitReport>>('/unit-reports/data', cleanFilter(filter))).data.data,
  exportExcel: async (filter: ReportFilter) => {
    const res = await apiClient.post('/unit-reports/export', cleanFilter(filter), { responseType: 'blob' });
    const disposition = String(res.headers['content-disposition'] ?? '');
    const filename = /filename="?([^"]+)"?/.exec(disposition)?.[1] ?? 'report-stok-unit.xlsx';
    const url = URL.createObjectURL(res.data as Blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
};

/* ── Hand-off ke tab cetak (localStorage: tab baru satu origin) ── */
const BROCHURE_KEY = 'ecatalogue.print.brochure';
const REPORT_KEY = 'ecatalogue.print.report';

export const printStore = {
  saveBrochure: (config: BrochureConfig) => localStorage.setItem(BROCHURE_KEY, JSON.stringify(config)),
  loadBrochure: (): BrochureConfig | null => { try { return JSON.parse(localStorage.getItem(BROCHURE_KEY) || 'null'); } catch { return null; } },
  saveReport: (filter: ReportFilter) => localStorage.setItem(REPORT_KEY, JSON.stringify(filter)),
  loadReport: (): ReportFilter | null => { try { return JSON.parse(localStorage.getItem(REPORT_KEY) || 'null'); } catch { return null; } },
};

export const brochurePublicUrl = (slug: string) => `${window.location.origin}/brosur/${slug}`;
