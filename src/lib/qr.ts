import qrcode from 'qrcode-generator';

/** QR modules for a text (error level H when a logo covers the middle). */
export function qrMatrix(value: string, withLogo = false): boolean[][] {
  const qr = qrcode(0, withLogo ? 'H' : 'M');
  qr.addData(value);
  qr.make();
  const n = qr.getModuleCount();
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => qr.isDark(r, c)));
}

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((ok, fail) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = fail;
    img.src = src;
  });

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/** A branded QR card as a PNG (for printing on a poster or the stand): logo, QR, link and a short line. */
export async function qrCardPng(opts: {
  url: string;
  logo: string;
  title: string;
  caption: string;
  rtl: boolean;
}): Promise<Blob> {
  const W = 1080;
  const H = 1350;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0B2C6E');
  bg.addColorStop(1, '#1C5AA6');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  await document.fonts?.ready;
  const logo = await loadImage(opts.logo).catch(() => null);
  // header: logo + name
  if (logo) g.drawImage(logo, W / 2 - 60, 70, 120, 120);
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.font = "800 64px 'Plus Jakarta Sans', 'IBM Plex Sans Arabic', system-ui, sans-serif";
  g.fillText('Mansoorah · منصورة', W / 2, 270);
  g.font = "600 40px 'IBM Plex Sans Arabic', 'Inter', system-ui, sans-serif";
  g.fillStyle = '#F2D493';
  g.direction = opts.rtl ? 'rtl' : 'ltr';
  g.fillText(opts.title, W / 2, 335);
  // QR on a white card
  const box = 700;
  const bx = (W - box) / 2;
  const by = 390;
  g.fillStyle = '#fff';
  roundRect(g, bx, by, box, box, 48);
  g.fill();
  const m = qrMatrix(opts.url, true);
  const n = m.length;
  const pad = 56;
  const cell = (box - pad * 2) / n;
  g.fillStyle = '#0B2C6E';
  m.forEach((row, r) =>
    row.forEach((on, col) => on && g.fillRect(bx + pad + col * cell, by + pad + r * cell, Math.ceil(cell), Math.ceil(cell))),
  );
  if (logo) {
    const s = box * 0.2;
    g.fillStyle = '#fff';
    roundRect(g, W / 2 - s / 2 - 12, by + box / 2 - s / 2 - 12, s + 24, s + 24, 28);
    g.fill();
    g.drawImage(logo, W / 2 - s / 2, by + box / 2 - s / 2, s, s);
  }
  // link + caption
  g.fillStyle = '#fff';
  g.direction = 'ltr';
  g.font = "700 38px 'Inter', system-ui, sans-serif";
  g.fillText(opts.url.replace(/^https?:\/\//, ''), W / 2, by + box + 90);
  g.direction = opts.rtl ? 'rtl' : 'ltr';
  g.font = "500 36px 'IBM Plex Sans Arabic', 'Inter', system-ui, sans-serif";
  g.fillStyle = 'rgba(255,255,255,.82)';
  g.fillText(opts.caption, W / 2, by + box + 150);
  return new Promise((ok) => c.toBlob((b) => ok(b!), 'image/png'));
}
