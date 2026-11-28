import { forwardRef, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { FaWhatsapp, FaInstagram, FaTiktok, FaFacebookF, FaGlobe } from 'react-icons/fa';
import { Calendar, Car, Fuel, Gauge, MapPin, Palette as PaletteIcon, Phone, Settings2 } from 'lucide-react';
import { cmsImageUrl } from '@/features/cms/cms.api';
import { formatNumber } from '@/core/utils/format';
import { sizePreset } from './brochure.sizes';
import { brochureUnitTitle, computeLayout, paginateItems, type BrochureLayoutMetrics } from './brochure.layout';
import type { ResolvedBrochure, ResolvedBrochureItem } from './brochure.types';

/* ───────────────────────── Helpers ───────────────────────── */

const DEFAULT_ACCENT = '#E8732C';
const SECOND_ACCENT = '#F5B544'; // aksen kedua (amber) — tetap selaras dengan oranye logo

const hexToRgb = (hex: string) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return { r: 232, g: 115, b: 44 };
  const n = parseInt(m[1], 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
};
const rgba = (hex: string, a: number) => { const { r, g, b } = hexToRgb(hex); return `rgba(${r},${g},${b},${a})`; };

const money = (value: number | null) => (value == null ? '-' : formatNumber(Math.round(value)));
const shortMoney = (value: number) => {
  if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(2).replace(/\.?0+$/, '').replace('.', ',')} M`;
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '').replace('.', ',')} Jt`;
  return formatNumber(value);
};
const waDisplay = (phone: string) => phone.replace(/\D/g, '').replace(/^62/, '0').replace(/(\d{4})(\d{4})(\d+)/, '$1-$2-$3');
const FUEL_LABEL: Record<string, string> = { BENSIN: 'Bensin', DIESEL: 'Diesel', HYBRID: 'Hybrid', LISTRIK: 'Listrik' };

/* ───────────────────────── Palet ───────────────────────── */

interface Palette {
  accent: string; accent2: string; bg: string; surface: string; surface2: string; border: string;
  ink: string; soft: string; imgBg: string; chipBg: string; chipInk: string; dark: boolean;
}

const paletteFor = (data: ResolvedBrochure): Palette => {
  const accent = data.layout.accentColor || data.site.primaryColor || DEFAULT_ACCENT;
  if (data.layout.theme === 'LIGHT') {
    return { accent, accent2: SECOND_ACCENT, bg: '#F4F2EF', surface: '#FFFFFF', surface2: '#F7F5F2', border: '#E6E1DA', ink: '#141416', soft: '#6E6A65', imgBg: 'linear-gradient(160deg,#FBFAF8 0%,#ECE8E3 100%)', chipBg: '#141416', chipInk: '#FFFFFF', dark: false };
  }
  return { accent, accent2: SECOND_ACCENT, bg: '#0C0C0E', surface: '#16161A', surface2: '#1D1D22', border: 'rgba(255,255,255,0.08)', ink: '#FAFAF9', soft: '#A3A3AD', imgBg: 'linear-gradient(160deg,#26262C 0%,#141417 100%)', chipBg: accent, chipInk: '#FFFFFF', dark: true };
};

/* ───────────────────────── Potongan UI ───────────────────────── */

/** Logo aplikasi: logo CMS (Pengaturan Situs) bila ada, fallback ke logo bawaan /logo.jpeg. */
const LogoMark = ({ data, size }: { data: ResolvedBrochure; size: number; palette: Palette }) => {
  const url = cmsImageUrl('site', data.site.logoFilename) ?? '/logo.jpeg';
  const isDefault = !data.site.logoFilename;
  return (
    <div style={{ width: size, height: size, borderRadius: size * 0.24, overflow: 'hidden', background: '#000', border: `1px solid ${rgba('#FFFFFF', 0.14)}`, flexShrink: 0 }}>
      <img
        src={url}
        crossOrigin={isDefault ? undefined : 'anonymous'}
        alt={data.site.companyName || 'GM Mobilindo'}
        style={{ width: '100%', height: '100%', objectFit: 'cover', transform: isDefault ? 'scale(1.55)' : undefined }}
      />
    </div>
  );
};

/** Nama file unit → URL publik. URL absolut/data-URI dipakai apa adanya (demo/preview). */
const unitImageSrc = (filename: string | null) => (filename && /^(https?:|data:)/.test(filename) ? filename : cmsImageUrl('unit', filename));

const CarImage = ({ filename, alt, palette, iconSize, radius, contain }: { filename: string | null; alt: string; palette: Palette; iconSize: number; radius: number; contain?: boolean }) => {
  const url = unitImageSrc(filename);
  return (
    <div style={{ width: '100%', height: '100%', borderRadius: radius, overflow: 'hidden', background: palette.imgBg, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
      {url
        ? <img src={url} crossOrigin={url.startsWith('data:') ? undefined : 'anonymous'} alt={alt} style={{ width: '100%', height: '100%', objectFit: contain ? 'contain' : 'cover' }} />
        : <Car size={iconSize} color={palette.soft} strokeWidth={1.4} />}
    </div>
  );
};

/** Label chip + angka besar (gaya price list modern). */
const PriceChip = ({ label, value, suffix, palette, fs, big, muted, inline }: { label: string; value: string; suffix?: string; palette: Palette; fs: (n: number) => number; big?: boolean; muted?: boolean; inline?: boolean }) => (
  <div style={inline
    ? { display: 'flex', alignItems: 'center', gap: fs(4) }
    : { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: fs(1.5) }}>
    <span style={{ minWidth: inline ? fs(30) : undefined, textAlign: 'center', background: muted ? 'transparent' : palette.chipBg, color: muted ? palette.soft : palette.chipInk, border: muted ? `1px solid ${palette.border}` : 'none', fontSize: fs(6.8), fontWeight: 800, letterSpacing: fs(0.5), padding: `${fs(1.2)}px ${fs(5)}px`, borderRadius: fs(3), textTransform: 'uppercase', lineHeight: 1.3 }}>
      {label}
    </span>
    <span style={{ fontSize: fs(big ? 15 : 12.5), fontWeight: 800, color: palette.ink, fontVariantNumeric: 'tabular-nums', letterSpacing: -0.2, lineHeight: 1.05, whiteSpace: 'nowrap' }}>
      {value}{suffix && <span style={{ fontSize: fs(big ? 10 : 8.5), color: palette.accent, fontWeight: 800, marginLeft: fs(2) }}>{suffix}</span>}
    </span>
  </div>
);

const priceChips = (item: ResolvedBrochureItem, data: ResolvedBrochure, palette: Palette, fs: (n: number) => number, big = false, inline = false) => {
  const { price } = item;
  const chips: ReactNode[] = [];
  const hasDp = data.show.dp && price.dpAmount != null;
  const hasAngs = data.show.installment && price.installmentAmount != null;
  if (hasDp) chips.push(<PriceChip key="dp" label="DP" value={money(price.dpAmount)} palette={palette} fs={fs} big={big} inline={inline} />);
  if (hasAngs) chips.push(<PriceChip key="angs" inline={inline} label={inline ? 'Angs' : 'Angsuran'} value={money(price.installmentAmount)} suffix={price.tenorMonths ? `x${price.tenorMonths}` : undefined} palette={palette} fs={fs} big={big} />);
  if (data.show.otr && item.otrPrice != null) {
    chips.push(hasDp || hasAngs
      ? <PriceChip key="otr" label="OTR" value={`Rp ${shortMoney(item.otrPrice)}`} palette={palette} fs={fs} muted inline={inline} />
      : <PriceChip key="otr" label="Harga OTR" value={money(item.otrPrice)} palette={palette} fs={fs} big />);
  }
  return chips;
};

const UnitTitle = ({ item, palette, fs, size = 11.5 }: { item: ResolvedBrochureItem; palette: Palette; fs: (n: number) => number; size?: number }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: fs(5), minWidth: 0 }}>
    <span style={{ width: fs(3), height: fs(size * 1.05), borderRadius: fs(2), background: `linear-gradient(180deg, ${palette.accent}, ${palette.accent2})`, flexShrink: 0 }} />
    <span style={{ fontWeight: 800, fontSize: fs(size), color: palette.ink, lineHeight: 1.1, letterSpacing: -0.1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{brochureUnitTitle(item)}</span>
  </div>
);

const Badge = ({ text, palette, fs }: { text: string; palette: Palette; fs: (n: number) => number }) => (
  <span style={{ background: `linear-gradient(90deg, ${palette.accent}, ${palette.accent2})`, color: '#fff', fontSize: fs(6.5), fontWeight: 800, padding: `${fs(1.5)}px ${fs(5)}px`, borderRadius: 999, textTransform: 'uppercase', letterSpacing: 0.4, whiteSpace: 'nowrap', flexShrink: 0 }}>{text}</span>
);

const metaText = (item: ResolvedBrochureItem, data: ResolvedBrochure) =>
  [data.show.km ? `${formatNumber(item.kilometer)} km` : null, data.show.color ? item.warna : null].filter(Boolean).join(' · ');

/* ── Kartu grid ── */
const UnitTile = ({ item, data, m, palette }: { item: ResolvedBrochureItem; data: ResolvedBrochure; m: BrochureLayoutMetrics; palette: Palette }) => {
  const fs = (px: number) => px * m.u * m.s;
  const meta = metaText(item, data);
  const chips = priceChips(item, data, palette, fs, false, true);
  return (
    <div style={{ height: m.cardH, display: 'flex', flexDirection: 'column', gap: fs(5), background: palette.surface, border: `1px solid ${palette.border}`, borderRadius: fs(11), padding: fs(7), overflow: 'hidden', boxSizing: 'border-box', position: 'relative' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: fs(4) }}>
        <UnitTitle item={item} palette={palette} fs={fs} />
        {item.badge && <Badge text={item.badge} palette={palette} fs={fs} />}
      </div>
      <div style={{ flex: 1, minHeight: 0, display: 'flex', gap: fs(7) }}>
        <div style={{ height: '100%', aspectRatio: '1 / 1', flexShrink: 0 }}>
          <CarImage filename={item.imageFilename} alt={item.name} palette={palette} iconSize={fs(24)} radius={fs(7)} />
        </div>
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: fs(3.5) }}>
          {meta && <div style={{ fontSize: fs(7.5), color: palette.soft, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{meta}</div>}
          {chips}
          {data.show.leasing && item.price.leasingName && <div style={{ fontSize: fs(6.5), color: palette.soft, fontWeight: 700, textTransform: 'uppercase' }}>via {item.price.leasingName}</div>}
        </div>
      </div>
    </div>
  );
};

/* ── Kartu unggulan (melintang penuh, 2 baris) ── */
const FeaturedTile = ({ item, data, m, palette }: { item: ResolvedBrochureItem; data: ResolvedBrochure; m: BrochureLayoutMetrics; palette: Palette }) => {
  const fs = (px: number) => px * m.u * m.s;
  const meta = metaText(item, data);
  return (
    <div style={{ gridColumn: '1 / -1', height: m.cardH * 2 + m.gap, display: 'flex', gap: fs(12), background: palette.surface, border: `1px solid ${palette.border}`, borderRadius: fs(14), padding: fs(12), boxSizing: 'border-box', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', right: -fs(60), top: -fs(60), width: fs(260), height: fs(260), borderRadius: '50%', background: `radial-gradient(circle, ${rgba(palette.accent, 0.35)} 0%, transparent 70%)` }} />
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: fs(7), position: 'relative' }}>
        <div style={{ display: 'flex', gap: fs(5), alignItems: 'center' }}>
          <Badge text={item.badge || 'Unit Unggulan'} palette={palette} fs={fs} />
        </div>
        <UnitTitle item={item} palette={palette} fs={fs} size={19} />
        {meta && <div style={{ fontSize: fs(9), color: palette.soft, fontWeight: 700 }}>{meta}</div>}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: fs(12), marginTop: fs(2) }}>{priceChips(item, data, palette, fs, true)}</div>
      </div>
      <div style={{ height: '100%', aspectRatio: '1 / 1', flexShrink: 0, position: 'relative' }}>
        <CarImage filename={item.imageFilename} alt={item.name} palette={palette} iconSize={fs(40)} radius={fs(10)} />
      </div>
    </div>
  );
};

/* ── Halaman showcase (1 unit, multi foto) ── */
const Showcase = ({ item, data, m, palette }: { item: ResolvedBrochureItem; data: ResolvedBrochure; m: BrochureLayoutMetrics; palette: Palette }) => {
  const u = m.u;
  const fs = (px: number) => px * u * Math.min(1.25, Math.max(0.85, m.s));
  const landscape = m.width > m.height;
  const images = item.images.length ? item.images : [item.imageFilename];
  const thumbs = images.slice(1, landscape ? 5 : 5);
  const specs = [
    { icon: <Calendar size={fs(11)} />, label: 'Tahun', value: String(item.tahun) },
    { icon: <Gauge size={fs(11)} />, label: 'Kilometer', value: `${formatNumber(item.kilometer)} km` },
    { icon: <Settings2 size={fs(11)} />, label: 'Transmisi', value: item.transmisi === 'AUTOMATIC' ? 'Automatic' : 'Manual' },
    item.bahanBakar ? { icon: <Fuel size={fs(11)} />, label: 'Bahan Bakar', value: FUEL_LABEL[item.bahanBakar] ?? item.bahanBakar } : null,
    item.warna ? { icon: <PaletteIcon size={fs(11)} />, label: 'Warna', value: item.warna } : null,
  ].filter(Boolean) as { icon: ReactNode; label: string; value: string }[];
  const schemes = item.offers.length ? item.offers : (item.price.dpAmount != null || item.price.installmentAmount != null
    ? [{ id: 'main', leasingName: item.price.leasingName, tenorMonths: item.price.tenorMonths ?? 0, dpAmount: item.price.dpAmount, installmentAmount: item.price.installmentAmount, leasingId: '' }]
    : []);

  const gallery = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: fs(7), height: '100%' }}>
      <div style={{ flex: 1, minHeight: 0, position: 'relative' }}>
        <CarImage filename={images[0] ?? null} alt={item.name} palette={palette} iconSize={fs(60)} radius={fs(14)} />
        {item.badge && <div style={{ position: 'absolute', top: fs(10), left: fs(10) }}><Badge text={item.badge} palette={palette} fs={(n) => fs(n) * 1.4} /></div>}
      </div>
      {thumbs.length > 0 && (
        <div style={{ height: landscape ? '22%' : '20%', display: 'grid', gridTemplateColumns: `repeat(${Math.max(thumbs.length, 3)}, minmax(0,1fr))`, gap: fs(7) }}>
          {thumbs.map((filename, index) => <div key={`${filename}-${index}`} style={{ aspectRatio: '1 / 1', height: '100%', maxWidth: '100%', justifySelf: 'center' }}><CarImage filename={filename} alt={`${item.name} ${index + 2}`} palette={palette} iconSize={fs(20)} radius={fs(9)} /></div>)}
        </div>
      )}
    </div>
  );

  const info = (
    <div style={{ display: 'flex', flexDirection: landscape ? 'column' : 'row', gap: fs(12), height: landscape ? '100%' : undefined }}>
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: fs(8) }}>
        <div>
          <div style={{ fontSize: fs(8), fontWeight: 800, color: palette.accent, letterSpacing: fs(1.6), textTransform: 'uppercase' }}>{[item.merek, item.tipe].filter(Boolean).join(' · ')}</div>
          <div style={{ fontSize: fs(24), fontWeight: 800, color: palette.ink, lineHeight: 1.05, letterSpacing: -0.5, marginTop: fs(3) }}>{brochureUnitTitle(item)}</div>
          {item.variant && <div style={{ fontSize: fs(9), color: palette.soft, fontWeight: 700, marginTop: fs(2) }}>{item.variant}</div>}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${landscape ? 2 : 3}, minmax(0, 1fr))`, gap: fs(6) }}>
          {specs.map((spec) => (
            <div key={spec.label} style={{ display: 'flex', alignItems: 'center', gap: fs(6), background: palette.surface, border: `1px solid ${palette.border}`, borderRadius: fs(8), padding: `${fs(5)}px ${fs(7)}px` }}>
              <span style={{ color: palette.accent, display: 'flex' }}>{spec.icon}</span>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: fs(6.5), color: palette.soft, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.4 }}>{spec.label}</div>
                <div style={{ fontSize: fs(9.5), color: palette.ink, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{spec.value}</div>
              </div>
            </div>
          ))}
        </div>
        {item.deskripsi && <div style={{ fontSize: fs(8.5), color: palette.soft, lineHeight: 1.45, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical' }}>{item.deskripsi}</div>}
      </div>
      <div style={{ width: landscape ? '100%' : '46%', flexShrink: 0, background: palette.surface, border: `1px solid ${palette.border}`, borderRadius: fs(12), padding: fs(11), boxSizing: 'border-box', position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column', gap: fs(8) }}>
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: fs(3), background: `linear-gradient(90deg, ${palette.accent}, ${palette.accent2})` }} />
        {data.show.otr && item.otrPrice != null && (
          <div>
            <div style={{ fontSize: fs(7), color: palette.soft, fontWeight: 800, letterSpacing: fs(1.2), textTransform: 'uppercase' }}>Harga OTR</div>
            <div style={{ fontSize: fs(22), fontWeight: 800, color: palette.ink, fontVariantNumeric: 'tabular-nums', letterSpacing: -0.4 }}>Rp {money(item.otrPrice)}</div>
          </div>
        )}
        {schemes.length > 0 && (data.show.dp || data.show.installment) && (
          <div>
            <div style={{ fontSize: fs(7), color: palette.soft, fontWeight: 800, letterSpacing: fs(1.2), textTransform: 'uppercase', marginBottom: fs(4) }}>Skema Kredit</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: fs(4) }}>
              {schemes.map((scheme) => (
                <div key={scheme.id} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', alignItems: 'end', gap: fs(6), background: palette.surface2, borderRadius: fs(7), padding: `${fs(5)}px ${fs(7)}px` }}>
                  {data.show.dp && <PriceChip label="DP" value={money(scheme.dpAmount)} palette={palette} fs={fs} />}
                  {data.show.installment && <PriceChip label={data.show.leasing && scheme.leasingName ? `Angs · ${scheme.leasingName}` : 'Angsuran'} value={money(scheme.installmentAmount)} suffix={scheme.tenorMonths ? `x${scheme.tenorMonths}` : undefined} palette={palette} fs={fs} />}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return landscape ? (
    <div style={{ display: 'flex', gap: fs(14), height: '100%' }}>
      <div style={{ width: '58%' }}>{gallery}</div>
      <div style={{ flex: 1, minWidth: 0 }}>{info}</div>
    </div>
  ) : (
    <div style={{ display: 'flex', flexDirection: 'column', gap: fs(12), height: '100%' }}>
      <div style={{ flex: 1, minHeight: 0 }}>{gallery}</div>
      <div style={{ flexShrink: 0 }}>{info}</div>
    </div>
  );
};

/* ───────────────────────── Halaman ───────────────────────── */

interface PageProps {
  data: ResolvedBrochure;
  items: ResolvedBrochureItem[];
  pageIndex: number;
  pageCount: number;
  m: BrochureLayoutMetrics;
  shareUrl?: string;
}

const BrochurePage = forwardRef<HTMLDivElement, PageProps>(({ data, items, pageIndex, pageCount, m, shareUrl }, ref) => {
  const palette = paletteFor(data);
  const u = m.u;
  const companyName = data.site.companyName || 'GM MOBILINDO';
  const tagline = data.site.tagline || 'Used Car Specialist';
  const address = data.branch?.address || data.site.address;
  const socials = [
    data.site.social?.instagram && { icon: <FaInstagram />, text: data.site.social.instagram.replace(/^https?:\/\/(www\.)?instagram\.com\//, '@').replace(/\/$/, '') },
    data.site.social?.tiktok && { icon: <FaTiktok />, text: data.site.social.tiktok.replace(/^https?:\/\/(www\.)?tiktok\.com\//, '').replace(/\/$/, '') },
    data.site.social?.facebook && { icon: <FaFacebookF />, text: data.site.social.facebook.replace(/^https?:\/\/(www\.)?facebook\.com\//, '').replace(/\/$/, '') },
    data.site.social?.website && { icon: <FaGlobe />, text: data.site.social.website.replace(/^https?:\/\//, '').replace(/\/$/, '') },
  ].filter(Boolean) as { icon: ReactNode; text: string }[];
  const qrValue = shareUrl || `${window.location.origin}/katalog`;
  const hasFooter = m.footerH > 40 * u;
  const withFeatured = m.featured && pageIndex === 0;
  const gridItems = withFeatured ? items.slice(1) : items;

  const pageStyle: CSSProperties = {
    width: m.width, height: m.height, background: palette.bg, color: palette.ink, position: 'relative', overflow: 'hidden',
    fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif", boxSizing: 'border-box', display: 'flex', flexDirection: 'column',
  };

  return (
    <div ref={ref} className="brochure-page" style={pageStyle}>
      {/* Header hitam + ornamen garis oranye */}
      <div style={{ height: m.headerH, background: '#0C0C0E', color: '#FAFAF9', padding: `${m.pad * 0.75}px ${m.pad}px ${m.pad * 0.6}px`, position: 'relative', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', overflow: 'hidden', flexShrink: 0 }}>
        <div style={{ position: 'absolute', right: -40 * u, top: -m.headerH * 0.2, height: m.headerH * 1.6, display: 'flex', gap: 10 * u, transform: 'skewX(-24deg)' }}>
          <div style={{ width: 26 * u, background: rgba(palette.accent, 0.95) }} />
          <div style={{ width: 12 * u, background: rgba(palette.accent2, 0.85) }} />
          <div style={{ width: 54 * u, background: rgba(palette.accent, 0.16) }} />
        </div>
        <div style={{ position: 'absolute', left: -60 * u, bottom: -120 * u, width: 260 * u, height: 260 * u, borderRadius: '50%', background: `radial-gradient(circle, ${rgba(palette.accent, 0.22)} 0%, transparent 70%)` }} />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 * u, position: 'relative', paddingRight: 90 * u }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 * u }}>
            <LogoMark data={data} size={40 * u} palette={palette} />
            <div style={{ lineHeight: 1 }}>
              <div style={{ fontWeight: 800, fontSize: 15.5 * u, letterSpacing: -0.2, textTransform: 'uppercase' }}>{companyName}</div>
              <div style={{ fontWeight: 800, fontSize: 7.5 * u, letterSpacing: 2.4 * u, color: palette.accent, textTransform: 'uppercase', marginTop: 4 * u }}>{tagline}</div>
            </div>
          </div>
          {data.branch?.name && (
            <div style={{ fontSize: 8 * u, fontWeight: 800, color: '#A3A3AD', textAlign: 'right', textTransform: 'uppercase', letterSpacing: 1.2 * u, border: `1px solid ${rgba('#FFFFFF', 0.15)}`, borderRadius: 999, padding: `${4 * u}px ${10 * u}px` }}>
              <MapPin size={8 * u} style={{ display: 'inline', verticalAlign: '-1px', marginRight: 3 * u }} />{data.branch.name}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 14 * u, position: 'relative' }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: 32 * u, lineHeight: 0.98, letterSpacing: -1 * u, textTransform: 'uppercase' }}>
              {data.title || 'Promo Spesial'}
            </div>
            {data.subtitle && <div style={{ fontSize: 10.5 * u, fontWeight: 600, color: '#BDBDC6', marginTop: 6 * u }}>{data.subtitle}</div>}
          </div>
          {data.highlight && (
            <div style={{ flexShrink: 0, background: `linear-gradient(90deg, ${palette.accent}, ${palette.accent2})`, color: '#fff', padding: `${8 * u}px ${16 * u}px`, fontWeight: 800, fontSize: 13 * u, textTransform: 'uppercase', letterSpacing: 0.3 * u, transform: 'skewX(-10deg)', borderRadius: 4 * u, marginRight: 70 * u }}>
              <div style={{ transform: 'skewX(10deg)' }}>{data.highlight}</div>
            </div>
          )}
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 3 * u, display: 'flex' }}>
          <div style={{ flex: 3, background: palette.accent }} /><div style={{ flex: 1, background: palette.accent2 }} />
        </div>
      </div>

      {/* Konten */}
      <div style={{ flex: 1, minHeight: 0, padding: `${m.pad * 0.55}px ${m.pad}px ${m.pad * 0.45}px`, position: 'relative' }}>
        {m.showcase && items[0] ? (
          <Showcase item={items[0]} data={data} m={m} palette={palette} />
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${m.columns}, minmax(0, 1fr))`, gap: m.gap }}>
            {withFeatured && items[0] && <FeaturedTile item={items[0]} data={data} m={m} palette={palette} />}
            {gridItems.map((item) => <UnitTile key={item.id} item={item} data={data} m={m} palette={palette} />)}
          </div>
        )}
        {!items.length && <div style={{ textAlign: 'center', color: palette.soft, fontSize: 12 * u, paddingTop: 60 * u }}>Belum ada unit yang tersedia di brosur ini.</div>}
      </div>

      {/* Footer */}
      {hasFooter ? (
        <div style={{ height: m.footerH, background: palette.dark ? '#050506' : '#0C0C0E', color: '#F5F5F4', padding: `${12 * u}px ${m.pad}px`, boxSizing: 'border-box', display: 'flex', gap: 14 * u, alignItems: 'stretch', position: 'relative', flexShrink: 0 }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3 * u, display: 'flex' }}>
            <div style={{ flex: 1, background: palette.accent2 }} /><div style={{ flex: 3, background: palette.accent }} />
          </div>
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 6 * u }}>
            {data.sales.length > 0 && (
              <div>
                <div style={{ fontSize: 7.5 * u, fontWeight: 800, letterSpacing: 1.8 * u, color: palette.accent, textTransform: 'uppercase', marginBottom: 5 * u }}>Hubungi Sales Kami</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', columnGap: 16 * u, rowGap: 4 * u }}>
                  {data.sales.map((sales) => (
                    <div key={sales.id} style={{ display: 'flex', alignItems: 'center', gap: 5 * u, fontSize: 10 * u, fontWeight: 700, whiteSpace: 'nowrap' }}>
                      <span style={{ width: 16 * u, height: 16 * u, borderRadius: '50%', background: '#25D366', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9.5 * u }}><FaWhatsapp /></span>
                      <span>{sales.name.split(' ')[0]}</span>
                      <span style={{ color: '#D4D4D8', fontVariantNumeric: 'tabular-nums' }}>{waDisplay(sales.phone)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div style={{ display: 'flex', flexWrap: 'wrap', columnGap: 14 * u, rowGap: 3 * u, fontSize: 8 * u, color: '#B4B4BC', fontWeight: 600 }}>
              {data.show.address && address && <span style={{ display: 'flex', alignItems: 'center', gap: 4 * u }}><MapPin size={9 * u} color={palette.accent} />{address}</span>}
              {data.show.address && !data.sales.length && (data.branch?.phone || data.site.phone) && <span style={{ display: 'flex', alignItems: 'center', gap: 4 * u }}><Phone size={9 * u} color={palette.accent} />{data.branch?.phone || data.site.phone}</span>}
              {data.show.social && socials.map((s) => <span key={s.text} style={{ display: 'flex', alignItems: 'center', gap: 4 * u }}><span style={{ color: palette.accent, display: 'flex' }}>{s.icon}</span>{s.text}</span>)}
            </div>
            {data.footerNote && <div style={{ fontSize: 7 * u, color: '#8B8B94', fontStyle: 'italic', lineHeight: 1.3 }}>{data.footerNote}</div>}
          </div>
          {data.show.qr && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3 * u, flexShrink: 0 }}>
              <div style={{ background: '#fff', padding: 4 * u, borderRadius: 6 * u }}>
                <QRCodeSVG value={qrValue} size={50 * u} level="M" />
              </div>
              <div style={{ fontSize: 6.5 * u, fontWeight: 800, color: '#B4B4BC', textTransform: 'uppercase', letterSpacing: 0.8 * u }}>{shareUrl ? 'Scan brosur' : 'Scan katalog'}</div>
            </div>
          )}
          {pageCount > 1 && <div style={{ position: 'absolute', right: m.pad, bottom: 4 * u, fontSize: 7 * u, color: '#6B6B73' }}>{pageIndex + 1}/{pageCount}</div>}
        </div>
      ) : <div style={{ height: m.footerH }} />}
    </div>
  );
});
BrochurePage.displayName = 'BrochurePage';

/* ───────────────────────── Ekspor utama ───────────────────────── */

interface BrochurePagesProps {
  data: ResolvedBrochure;
  shareUrl?: string;
  /** Jarak antar halaman di layar (tidak berlaku saat cetak). */
  gap?: number;
  pageRefs?: React.MutableRefObject<(HTMLDivElement | null)[]>;
}

/** Semua halaman brosur dalam ukuran asli (px). Dipakai halaman cetak, publik, dan preview (di-scale). */
export const BrochurePages = ({ data, shareUrl, gap = 24, pageRefs }: BrochurePagesProps) => {
  const m = useMemo(() => computeLayout(data), [data]);
  const pages = useMemo(() => paginateItems(data.items, m), [data.items, m]);
  return (
    <div className="brochure-pages" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap }}>
      {pages.map((items, index) => (
        <BrochurePage
          key={index}
          ref={(el) => { if (pageRefs) pageRefs.current[index] = el; }}
          data={data}
          items={items}
          pageIndex={index}
          pageCount={pages.length}
          m={m}
          shareUrl={shareUrl}
        />
      ))}
    </div>
  );
};

/** Wrapper yang men-scale halaman agar pas dengan lebar container (preview di modal / layar HP). */
export const ScaledBrochure = ({ data, shareUrl, maxScale = 1, pageRefs }: { data: ResolvedBrochure; shareUrl?: string; maxScale?: number; pageRefs?: React.MutableRefObject<(HTMLDivElement | null)[]> }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ scale: 0.5, height: 0, offset: 0 });
  const width = sizePreset(data.layout.size).width;

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const scale = Math.min(maxScale, el.clientWidth / width);
      setBox({ scale, height: (innerRef.current?.scrollHeight ?? 0) * scale, offset: Math.max(0, (el.clientWidth - width * scale) / 2) });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    if (innerRef.current) ro.observe(innerRef.current);
    return () => ro.disconnect();
  }, [width, maxScale, data]);

  return (
    <div ref={containerRef} style={{ width: '100%', height: box.height, overflow: 'hidden' }}>
      <div ref={innerRef} style={{ width, transform: `scale(${box.scale})`, transformOrigin: 'top left', marginLeft: box.offset }}>
        <BrochurePages data={data} shareUrl={shareUrl} gap={28} pageRefs={pageRefs} />
      </div>
    </div>
  );
};
