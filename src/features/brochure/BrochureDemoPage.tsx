import { useMemo, useState } from 'react';
import { ScaledBrochure } from './BrochureSheet';
import type { BrochureSize, ResolvedBrochure, ResolvedBrochureItem } from './brochure.types';

/**
 * Halaman demo desain brosur (HANYA mode dev, /brosur-demo).
 * Memakai data contoh + ilustrasi mobil SVG supaya desain bisa dicek tanpa backend.
 */

const carSvg = (body: string, view: 'side' | 'front' = 'side') => {
  const svg = view === 'side'
    ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260"><defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7f5f2"/><stop offset="1" stop-color="#dcd7d0"/></linearGradient><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${body}" stop-opacity="0.85"/><stop offset="1" stop-color="${body}"/></linearGradient></defs><rect width="400" height="260" fill="url(#bg)"/><ellipse cx="200" cy="205" rx="165" ry="14" fill="#000" opacity="0.18"/><path d="M50 180 L58 140 Q66 124 92 120 L140 114 Q170 82 214 80 L262 80 Q296 82 322 112 L346 122 Q362 128 360 150 L356 180 Z" fill="url(#b)"/><path d="M150 116 Q174 92 212 90 L250 90 L254 116 Z" fill="#1d2430" opacity="0.85"/><path d="M262 90 Q292 92 312 114 L262 116 Z" fill="#1d2430" opacity="0.85"/><rect x="62" y="150" width="290" height="5" fill="#fff" opacity="0.25"/><circle cx="118" cy="182" r="27" fill="#18181b"/><circle cx="118" cy="182" r="14" fill="#a1a1aa"/><circle cx="296" cy="182" r="27" fill="#18181b"/><circle cx="296" cy="182" r="14" fill="#a1a1aa"/><rect x="340" y="132" width="16" height="8" rx="3" fill="#fde68a"/></svg>`
    : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a2a30"/><stop offset="1" stop-color="#121214"/></linearGradient></defs><rect width="400" height="260" fill="url(#bg)"/><ellipse cx="200" cy="215" rx="150" ry="12" fill="#000" opacity="0.5"/><path d="M80 200 L84 150 Q90 128 120 122 L150 86 Q160 74 180 74 L220 74 Q240 74 250 86 L280 122 Q310 128 316 150 L320 200 Z" fill="${body}"/><path d="M158 92 L242 92 L262 122 L138 122 Z" fill="#1d2430"/><rect x="104" y="146" width="44" height="12" rx="5" fill="#fef3c7"/><rect x="252" y="146" width="44" height="12" rx="5" fill="#fef3c7"/><rect x="164" y="160" width="72" height="18" rx="4" fill="#111"/><rect x="88" y="196" width="34" height="20" rx="4" fill="#111"/><rect x="278" y="196" width="34" height="20" rx="4" fill="#111"/></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

const unit = (name: string, tahun: number, transmisi: 'MANUAL' | 'AUTOMATIC', color: string, dp: number | null, angs: number | null, otr: number, extra: Partial<ResolvedBrochureItem> = {}): ResolvedBrochureItem => ({
  id: `${name}-${tahun}-${color}`,
  name, merek: name.split(' ')[0], tipe: name.split(' ')[0], variant: null, tahun, transmisi,
  kilometer: 20000 + tahun * 7 % 90000, warna: 'Merah', bahanBakar: 'BENSIN',
  imageFilename: carSvg(color), images: [carSvg(color)], deskripsi: null, otrPrice: otr, badge: null, offers: [],
  price: { mode: dp != null ? 'OFFER' : 'OTR', dpAmount: dp, installmentAmount: angs, tenorMonths: angs ? 59 : null, leasingName: 'Adira' },
  ...extra,
});

const UNITS: ResolvedBrochureItem[] = [
  unit('AYLA X', 2021, 'MANUAL', '#d62828', 13_000_000, 3_150_000, 125_000_000, { badge: 'Hot Deal' }),
  unit('BRIO E', 2012, 'MANUAL', '#18181b', 20_000_000, 2_805_000, 110_000_000),
  unit('JUKE RX', 2012, 'AUTOMATIC', '#c1121f', 15_000_000, 3_145_000, 128_000_000),
  unit('BRIO E SATYA', 2018, 'MANUAL', '#e63946', 12_000_000, 3_605_000, 135_000_000, { badge: 'Baru Masuk' }),
  unit('YARIS E', 2013, 'AUTOMATIC', '#27272a', 15_000_000, 3_325_000, 140_000_000),
  unit('XENIA LI', 2011, 'MANUAL', '#6b2737', 10_000_000, 2_280_000, 92_000_000),
  unit('CALYA G', 2016, 'MANUAL', '#d00000', 20_000_000, 2_805_000, 118_000_000),
  unit('AVANZA G', 2011, 'MANUAL', '#5e3023', 25_000_000, 2_805_000, 105_000_000),
  unit('IGNIS GX', 2018, 'AUTOMATIC', '#e85d04', 5_000_000, 3_445_000, 145_000_000, { badge: 'DP 5 Jt' }),
  unit('KIA RIO SE', 2013, 'MANUAL', '#dc2f02', 25_000_000, 2_338_000, 98_000_000),
  unit('RUSH S TRD', 2013, 'MANUAL', '#f8f9fa', 15_000_000, 3_745_000, 165_000_000),
  unit('MOBILIO E', 2017, 'MANUAL', '#6c757d', 22_000_000, 3_605_000, 138_000_000),
  unit('YARIS E', 2013, 'MANUAL', '#adb5bd', 20_000_000, 3_125_000, 132_000_000),
  unit('LIVINA XV', 2018, 'MANUAL', '#f1f3f5', 15_000_000, 3_150_000, 158_000_000),
  unit('JUKE RX', 2011, 'AUTOMATIC', '#868e96', 13_000_000, 3_006_000, 120_000_000),
  unit('AGYA G', 2015, 'MANUAL', '#212529', null, null, 95_000_000),
];

const SHOWCASE_UNIT: ResolvedBrochureItem = unit('BRIO E SATYA CVT', 2016, 'AUTOMATIC', '#d62828', 15_000_000, 3_450_000, 125_000_000, {
  badge: 'Unit Pilihan',
  kilometer: 14000,
  warna: 'Merah Metalik',
  variant: 'Honda Brio Satya E CVT',
  deskripsi: 'Kondisi istimewa, servis rutin di bengkel resmi, pajak panjang, interior bersih bebas bau. Siap pakai tanpa perbaikan.',
  images: [carSvg('#d62828'), carSvg('#d62828', 'front'), carSvg('#b91c1c'), carSvg('#991b1b', 'front'), carSvg('#ef4444')],
  offers: [
    { id: 'o1', leasingId: 'l1', leasingName: 'Adira', tenorMonths: 59, dpAmount: 15_000_000, installmentAmount: 3_450_000 },
    { id: 'o2', leasingId: 'l2', leasingName: 'BCA Finance', tenorMonths: 47, dpAmount: 20_000_000, installmentAmount: 3_890_000 },
    { id: 'o3', leasingId: 'l3', leasingName: 'MTF', tenorMonths: 35, dpAmount: 25_000_000, installmentAmount: 4_650_000 },
  ],
});

const base = (overrides: Omit<Partial<ResolvedBrochure>, 'layout'> & { layout?: Partial<ResolvedBrochure['layout']> }): ResolvedBrochure => ({
  title: 'Promo Akhir Tahun',
  subtitle: 'Unit siap pakai · surat lengkap · bisa kredit & tukar tambah',
  highlight: 'DP mulai 5 Juta',
  footerNote: '*Harga & angsuran dapat berubah sewaktu-waktu, syarat dan ketentuan berlaku.',
  show: { otr: true, dp: true, installment: true, km: false, color: false, leasing: false, qr: true, address: true, social: true },
  items: UNITS,
  unavailableCount: 0,
  sales: [{ id: 's1', name: 'Andi Pratama', phone: '081234561234' }, { id: 's2', name: 'Rina Lestari', phone: '081398765678' }, { id: 's3', name: 'Dimas', phone: '085711112222' }],
  branch: { id: 'b1', name: 'Bandung', address: 'Jl. Soekarno Hatta No. 123, Bandung', phone: '022-1234567' },
  site: {
    companyName: 'GM MOBILINDO', tagline: 'Used Car Specialist', logoFilename: null, primaryColor: '#E8732C',
    whatsappNumber: null, phone: null, address: null, email: null,
    social: { instagram: 'https://instagram.com/gmmobilindo', tiktok: 'https://tiktok.com/@gmmobilindo', facebook: null, website: 'https://gmmobilindo.com' },
  },
  generatedAt: new Date().toISOString(),
  ...overrides,
  layout: { size: 'A4_PORTRAIT', columns: 2, scale: 1, theme: 'DARK', mode: 'GRID', featured: false, accentColor: null, ...overrides.layout },
});

const CASES: { key: string; label: string; data: ResolvedBrochure }[] = [
  { key: 'a4-dark', label: 'A4 · Banyak unit · Gelap', data: base({}) },
  { key: 'a4-featured', label: 'A4 · Unit unggulan · Gelap', data: base({ layout: { featured: true } }) },
  { key: 'a4-light', label: 'A4 · 3 kolom kecil · Terang', data: base({ layout: { theme: 'LIGHT', columns: 3, scale: 0.8 } }) },
  { key: 'story', label: 'Story / TikTok · 9:16', data: base({ layout: { size: 'STORY' as BrochureSize, featured: true }, items: UNITS.slice(0, 13) }) },
  { key: 'feed', label: 'Instagram Feed · 4:5', data: base({ layout: { size: 'IG_FEED' as BrochureSize, scale: 1.15 }, items: UNITS.slice(0, 8), show: { otr: false, dp: true, installment: true, km: true, color: false, leasing: false, qr: false, address: true, social: true } }) },
  { key: 'showcase-a4', label: 'Showcase 1 unit · A4', data: base({ layout: { mode: 'SHOWCASE' }, items: [SHOWCASE_UNIT], title: 'Unit Pilihan Minggu Ini', highlight: 'DP 15 Juta' }) },
  { key: 'showcase-story', label: 'Showcase 1 unit · Story', data: base({ layout: { mode: 'SHOWCASE', size: 'STORY' as BrochureSize }, items: [SHOWCASE_UNIT], title: 'Ready Stock', highlight: 'Angs 3,4 Jt-an', show: { otr: true, dp: true, installment: true, km: true, color: true, leasing: true, qr: true, address: true, social: true } }) },
  { key: 'wide', label: 'Banner lebar 16:9 · Terang', data: base({ layout: { size: 'WIDE' as BrochureSize, theme: 'LIGHT', featured: true }, items: UNITS.slice(0, 11) }) },
];

export const BrochureDemoPage = ({ initialCase }: { initialCase?: string }) => {
  const [active, setActive] = useState(initialCase && CASES.some((c) => c.key === initialCase) ? initialCase : CASES[0].key);
  const current = useMemo(() => CASES.find((c) => c.key === active) ?? CASES[0], [active]);
  return (
    <div className="min-h-screen bg-[#E9E6E2] p-4">
      <div className="mx-auto mb-4 flex max-w-5xl flex-wrap gap-2">
        {CASES.map((c) => (
          <button key={c.key} onClick={() => setActive(c.key)} className={`rounded-full px-3 py-1.5 text-[12px] font-bold ${c.key === active ? 'bg-black text-white' : 'bg-white text-ink'}`}>{c.label}</button>
        ))}
      </div>
      <div className="mx-auto" style={{ maxWidth: current.data.layout.size === 'WIDE' ? 1000 : 760 }}>
        <ScaledBrochure key={current.key} data={current.data} shareUrl="https://gmmobilindo.com/brosur/demo1234" />
      </div>
    </div>
  );
};
