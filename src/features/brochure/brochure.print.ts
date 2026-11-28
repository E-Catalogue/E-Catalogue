import { toPng } from 'html-to-image';

const STYLE_ID = 'print-page-style';

/** Pasang aturan @page sesuai ukuran (A4, 1080×1920, dll) — dipakai dialog cetak browser (Simpan sebagai PDF). */
export const applyPrintPage = (pageSize: string, margin = '0') => {
  let el = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
  if (!el) {
    el = document.createElement('style');
    el.id = STYLE_ID;
    document.head.appendChild(el);
  }
  el.textContent = `@page { size: ${pageSize}; margin: ${margin}; }`;
};

/** Tunggu semua gambar di dalam root selesai dimuat (supaya PDF/PNG tidak bolong). */
export const waitForImages = async (root: ParentNode = document) => {
  const images = Array.from(root.querySelectorAll('img'));
  await Promise.all(images.map((img) => (img.complete ? Promise.resolve() : new Promise<void>((resolve) => {
    img.addEventListener('load', () => resolve(), { once: true });
    img.addEventListener('error', () => resolve(), { once: true });
  }))));
  if ('fonts' in document) await (document as Document & { fonts: FontFaceSet }).fonts.ready;
};

const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'brosur';

/** Unduh tiap halaman sebagai PNG resolusi asli (untuk IG/TikTok/WA). */
export const downloadPagesAsPng = async (pages: (HTMLElement | null)[], title: string) => {
  const list = pages.filter(Boolean) as HTMLElement[];
  for (let i = 0; i < list.length; i += 1) {
    const node = list[i];
    await waitForImages(node);
    const dataUrl = await toPng(node, {
      pixelRatio: node.offsetWidth >= 1000 ? 1 : 2,
      cacheBust: true,
      width: node.offsetWidth,
      height: node.offsetHeight,
      style: { transform: 'none' },
    });
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `${slugify(title)}${list.length > 1 ? `-${i + 1}` : ''}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }
};
