import { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, Download, ImagePlus, Move, RotateCw, Scan, ZoomIn } from 'lucide-react';
import { useI18n, type TKey } from '../i18n';
import { Seo } from '../components/layout/Seo';
import { PageHero } from '../components/layout/PageHero';
import { ButtonLink } from '../components/ui/primitives';
import { useToast } from '../components/ui/Toast';
import { getService } from '../data/services';
import { AR_DEVICES, svgUrl } from '../data/arDevices';
import { track } from '../lib/track';

type Source = 'camera' | 'photo' | 'sample';

const loadImg = (src: string) =>
  new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = src;
  });

/** Draws `src` (w×h) to fill the canvas like CSS object-fit: cover. */
function cover(ctx: CanvasRenderingContext2D, src: CanvasImageSource, sw: number, sh: number, dw: number, dh: number) {
  const s = Math.max(dw / sw, dh / sh);
  ctx.drawImage(src, (dw - sw * s) / 2, (dh - sh * s) / 2, sw * s, sh * s);
}

/** "See it on your wall": camera or photo, with a drawn device you can move, resize and turn. */
export default function ArPreview() {
  const { t, loc, omr } = useI18n();
  const toast = useToast();
  const stage = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [source, setSource] = useState<Source>('sample');
  const [photo, setPhoto] = useState<string | null>(null);
  const [deviceId, setDeviceId] = useState(AR_DEVICES[0].id);
  const [pos, setPos] = useState({ x: 50, y: 52 });
  const [size, setSize] = useState(100);
  const [angle, setAngle] = useState(0);
  const drag = useRef<{ dx: number; dy: number } | null>(null);
  const device = AR_DEVICES.find((d) => d.id === deviceId)!;
  const service = getService(device.slug);

  const stopCamera = () => {
    stream.current?.getTracks().forEach((tr) => tr.stop());
    stream.current = null;
  };
  useEffect(() => stopCamera, []);

  const startCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) return toast(t('ar.noCamera'), 'info');
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      stopCamera();
      stream.current = s;
      setSource('camera');
      track('ar_camera', {});
      requestAnimationFrame(() => {
        if (video.current) {
          video.current.srcObject = s;
          void video.current.play().catch(() => undefined);
        }
      });
    } catch {
      toast(t('ar.denied'), 'info');
    }
  };

  const onPhoto = (f: File | undefined) => {
    if (!f || !f.type.startsWith('image/')) return;
    stopCamera();
    if (photo) URL.revokeObjectURL(photo);
    setPhoto(URL.createObjectURL(f));
    setSource('photo');
  };

  const onDown = (e: React.PointerEvent) => {
    const r = stage.current!.getBoundingClientRect();
    drag.current = { dx: e.clientX - (r.left + (pos.x / 100) * r.width), dy: e.clientY - (r.top + (pos.y / 100) * r.height) };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const r = stage.current!.getBoundingClientRect();
    const x = ((e.clientX - drag.current.dx - r.left) / r.width) * 100;
    const y = ((e.clientY - drag.current.dy - r.top) / r.height) * 100;
    setPos({ x: Math.min(100, Math.max(0, x)), y: Math.min(100, Math.max(0, y)) });
  };
  const onKey = (e: React.KeyboardEvent) => {
    const m = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key];
    if (!m) return;
    e.preventDefault();
    setPos((p) => ({ x: Math.min(100, Math.max(0, p.x + m[0])), y: Math.min(100, Math.max(0, p.y + m[1])) }));
  };

  const snapshot = async () => {
    const el = stage.current;
    if (!el) return;
    const { width: w, height: h } = el.getBoundingClientRect();
    const k = Math.min(2, window.devicePixelRatio || 1);
    const c = document.createElement('canvas');
    c.width = Math.round(w * k);
    c.height = Math.round(h * k);
    const ctx = c.getContext('2d')!;
    ctx.scale(k, k);
    if (source === 'camera' && video.current?.videoWidth) {
      cover(ctx, video.current, video.current.videoWidth, video.current.videoHeight, w, h);
    } else if (source === 'photo' && photo) {
      const img = await loadImg(photo);
      cover(ctx, img, img.naturalWidth, img.naturalHeight, w, h);
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#efe6d8');
      g.addColorStop(0.78, '#e4d7c3');
      g.addColorStop(0.78, '#c9b597');
      g.addColorStop(1, '#bba480');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
    const img = await loadImg(svgUrl(device.svg));
    const s = size / 100;
    ctx.save();
    ctx.translate((pos.x / 100) * w, (pos.y / 100) * h);
    ctx.rotate((angle * Math.PI) / 180);
    ctx.shadowColor = 'rgba(0,0,0,.35)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    ctx.drawImage(img, (-device.w * s) / 2, (-device.h * s) / 2, device.w * s, device.h * s);
    ctx.restore();
    ctx.fillStyle = 'rgba(0,32,96,.8)';
    ctx.fillRect(0, h - 28, w, 28);
    ctx.fillStyle = '#fff';
    ctx.font = '600 13px Arial';
    ctx.fillText(`Mansoorah · ${service ? loc(service.title) : ''} · ${t('ar.preview')}`, 12, h - 10);
    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = `mansoorah-${device.id}.png`;
    a.click();
    track('ar_snapshot', { device: device.id });
  };

  return (
    <>
      <Seo title={t('meta.ar.title')} description={t('meta.ar.description')} />
      <PageHero title={t('ar.title')} sub={t('ar.sub')} crumbs={[{ label: t('ar.title') }]} compact />
      <section className="container-x grid gap-6 py-10 lg:grid-cols-[1.5fr_1fr]">
        <div className="card min-w-0 overflow-hidden">
          <div
            ref={stage}
            className={`ar-stage relative aspect-[4/3] w-full touch-none overflow-hidden select-none ${source === 'sample' ? 'is-sample' : ''}`}
            data-ar-stage
          >
            {source === 'camera' && (
              <video ref={video} className="absolute inset-0 size-full object-cover" playsInline muted autoPlay />
            )}
            {source === 'photo' && photo && <img src={photo} alt="" className="absolute inset-0 size-full object-cover" />}
            <button
              type="button"
              className="ar-device absolute cursor-grab active:cursor-grabbing"
              style={{
                left: `${pos.x}%`,
                top: `${pos.y}%`,
                width: device.w * (size / 100),
                height: device.h * (size / 100),
                transform: `translate(-50%, -50%) rotate(${angle}deg)`,
              }}
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={() => (drag.current = null)}
              onPointerCancel={() => (drag.current = null)}
              onKeyDown={onKey}
              aria-label={t('ar.move')}
              data-ar-device
            >
              <img src={svgUrl(device.svg)} alt="" className="pointer-events-none size-full" draggable={false} />
            </button>
            <span className="absolute start-3 top-3 rounded-full bg-black/55 px-3 py-1 text-xs font-semibold text-white">
              <Scan className="me-1 inline size-3.5" aria-hidden="true" />
              {t(`ar.src.${source}` as TKey)}
            </span>
          </div>
          <div className="flex flex-wrap gap-2 border-t border-line p-3">
            {source === 'camera' ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  stopCamera();
                  setSource('sample');
                }}
              >
                <CameraOff className="size-4" aria-hidden="true" />
                {t('ar.stop')}
              </button>
            ) : (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => void startCamera()} data-ar-camera>
                <Camera className="size-4" aria-hidden="true" />
                {t('ar.camera')}
              </button>
            )}
            <label className="btn btn-secondary btn-sm cursor-pointer">
              <ImagePlus className="size-4" aria-hidden="true" />
              {t('ar.photo')}
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => onPhoto(e.target.files?.[0])} />
            </label>
            <button type="button" className="btn btn-secondary btn-sm ms-auto" onClick={() => void snapshot()} data-ar-snap>
              <Download className="size-4" aria-hidden="true" />
              {t('ar.snap')}
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <div className="card p-5">
            <h2 className="font-heading text-lg font-extrabold text-heading">{t('ar.pick')}</h2>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {AR_DEVICES.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  aria-pressed={d.id === deviceId}
                  className={`grid place-items-center gap-1 rounded-xl border p-2 text-xs font-semibold ${d.id === deviceId ? 'border-brand-500 bg-brand-100/60' : 'border-line hover:border-brand-500'}`}
                  onClick={() => {
                    setDeviceId(d.id);
                    setAngle(0);
                    setSize(100);
                  }}
                  data-ar-pick={d.id}
                >
                  <img src={svgUrl(d.svg)} alt="" className="h-12 w-auto" />
                  {t(`ar.devices.${d.id}` as TKey)}
                </button>
              ))}
            </div>
            <label className="mt-4 flex items-center gap-3 text-sm">
              <ZoomIn className="size-4 text-muted" aria-hidden="true" />
              <span className="w-16 shrink-0">{t('ar.size')}</span>
              <input type="range" min={40} max={260} value={size} onChange={(e) => setSize(+e.target.value)} className="flex-1" />
            </label>
            <label className="mt-2 flex items-center gap-3 text-sm">
              <RotateCw className="size-4 text-muted" aria-hidden="true" />
              <span className="w-16 shrink-0">{t('ar.turn')}</span>
              <input
                type="range"
                min={-45}
                max={45}
                value={angle}
                onChange={(e) => setAngle(+e.target.value)}
                className="flex-1"
              />
            </label>
            <p className="mt-3 flex items-center gap-2 text-xs text-muted">
              <Move className="size-3.5" aria-hidden="true" />
              {t('ar.hint')}
            </p>
          </div>
          {service && (
            <div className="card p-5">
              <p className="text-sm text-muted">{t('ar.installs')}</p>
              <p className="mt-1 font-heading text-lg font-extrabold text-heading">{loc(service.title)}</p>
              <p className="text-sm">{omr(service.price)}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <ButtonLink to={`/book/${service.slug}`} size="sm">
                  {t('ar.book')}
                </ButtonLink>
                <ButtonLink to={`/services/${service.slug}`} variant="secondary" size="sm">
                  {t('ar.details')}
                </ButtonLink>
              </div>
            </div>
          )}
          <p className="text-xs text-muted">{t('ar.note')}</p>
        </div>
      </section>
    </>
  );
}
