import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { Box, CalendarPlus, Check, MessageCircle, Plus, RotateCcw, Sparkles } from 'lucide-react';
import { useI18n, type TKey } from '../i18n';
import { Seo } from '../components/layout/Seo';
import { PageHero } from '../components/layout/PageHero';
import { ServiceIcon } from '../components/service/ServiceIcon';
import { ButtonLink, ExternalButton } from '../components/ui/primitives';
import { STARTER_PACKAGE, getService, visibleServices } from '../data/services';
import { whatsappLink } from '../lib/whatsapp';
import { track } from '../lib/track';

type RoomId = 'majlis' | 'kitchen' | 'office' | 'entrance' | 'bedroom' | 'garden';
interface Room {
  id: RoomId;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Services that make sense in this room. */
  ideas: string[];
  outdoor?: boolean;
}

/** Floor plan of a typical Omani villa, in scene pixels (640 × 420). */
const ROOMS: Room[] = [
  { id: 'majlis', x: 0, y: 0, w: 250, h: 200, ideas: ['smart-lighting', 'smart-ac-controller', 'wifi-network'] },
  { id: 'kitchen', x: 250, y: 0, w: 190, h: 200, ideas: ['iot-hub', 'smart-lighting', 'tech-repair'] },
  { id: 'office', x: 440, y: 0, w: 200, h: 200, ideas: ['wifi-network', 'tech-repair'] },
  { id: 'entrance', x: 0, y: 200, w: 160, h: 220, ideas: ['smart-door-lock', 'video-doorbell', 'security-cameras'] },
  { id: 'bedroom', x: 160, y: 200, w: 280, h: 220, ideas: ['smart-lighting', 'smart-ac-controller'] },
  { id: 'garden', x: 440, y: 200, w: 200, h: 220, ideas: ['security-cameras', 'smart-lighting'], outdoor: true },
];
const WALL = 46;
const SCENE_W = 640;
const SCENE_H = 420;

const key = (room: RoomId, slug: string) => `${room}:${slug}`;

/** "Design your smart home": a rotatable 3D villa, tap a room, add devices, see the fixed-price plan. */
export default function Designer() {
  const { t, loc, omr } = useI18n();
  const [rot, setRot] = useState(-32);
  const [tilt, setTilt] = useState(56);
  const [room, setRoom] = useState<RoomId>('entrance');
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const [scale, setScale] = useState(1);
  const [view, setView] = useState<'3d' | 'plan'>('3d');
  const flat = view === 'plan';
  const wrap = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; rot: number; tilt: number; moved: boolean } | null>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(Math.min(1, (e.contentRect.width - 24) / 840)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const live = useMemo(() => new Set(visibleServices().map((s) => s.slug)), []);
  const current = ROOMS.find((r) => r.id === room)!;
  const ideas = current.ideas.filter((s) => live.has(s));

  const toggle = (r: RoomId, slug: string) => {
    setPicked((prev) => {
      const next = new Set(prev);
      const k = key(r, slug);
      if (next.has(k)) next.delete(k);
      else {
        next.add(k);
        track('designer_add', { room: r, slug });
      }
      return next;
    });
  };

  // One visit per service, whatever the number of rooms: prices are fixed per service.
  const plan = useMemo(() => {
    const slugs = [...new Set([...picked].map((k) => k.split(':')[1]))];
    const items = slugs.map((s) => getService(s)).filter((s): s is NonNullable<typeof s> => !!s);
    const sum = items.reduce((n, s) => n + s.price, 0);
    const pkg = STARTER_PACKAGE.components.every((c) => slugs.includes(c));
    const pkgSave = pkg ? STARTER_PACKAGE.separatePrice - STARTER_PACKAGE.price : 0;
    return { items, sum, pkg, pkgSave, total: sum - pkgSave };
  }, [picked]);

  const roomsWith = (slug: string) =>
    ROOMS.filter((r) => picked.has(key(r.id, slug))).map((r) => t(`designer.rooms.${r.id}` as TKey));

  const onDown = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, y: e.clientY, rot, tilt, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true;
    setRot(d.rot + dx * 0.4);
    setTilt(Math.min(72, Math.max(30, d.tilt - dy * 0.3)));
  };
  const onUp = () => {
    drag.current = null;
  };
  const onKey = (e: React.KeyboardEvent) => {
    const step = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, 5], ArrowDown: [0, -5] }[e.key];
    if (!step) return;
    e.preventDefault();
    setRot((r) => r + step[0]);
    setTilt((v) => Math.min(72, Math.max(30, v + step[1])));
  };
  const choose = (id: RoomId) => {
    if (drag.current?.moved) return;
    setRoom(id);
  };

  // Keep labels and pins readable when the scene is shrunk on phones.
  const ui = Math.min(2.2, 1 / Math.max(scale, 0.3));
  const billboard: CSSProperties = {
    transform: flat ? `scale(${ui})` : `rotateZ(${-rot}deg) rotateX(${-tilt}deg) scale(${ui})`,
  };
  const label: CSSProperties = {
    fontSize: 13 * ui,
    transform: flat ? undefined : `translateZ(18px) rotateZ(${-rot}deg) rotateX(${-tilt}deg)`,
  };
  const waText = t('designer.waMessage', {
    list: plan.items.map((s) => `• ${loc(s.title)} (${omr(s.price)})`).join('\n'),
    total: omr(plan.total),
  });

  return (
    <>
      <Seo title={t('meta.designer.title')} description={t('meta.designer.description')} />
      <PageHero title={t('designer.title')} sub={t('designer.sub')} crumbs={[{ label: t('designer.title') }]} compact />
      <section className="container-x grid gap-6 overflow-x-clip py-10 lg:grid-cols-[1.5fr_1fr]">
        <div className="card min-w-0">
          <div
            ref={wrap}
            className="designer-stage relative grid touch-none place-items-center select-none"
            style={{ height: 520 * scale + 40 }}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onKeyDown={onKey}
            tabIndex={0}
            role="application"
            aria-label={t('designer.rotate')}
            data-designer-stage
          >
            {/* No 2D scale wrapper and no overflow clip around the 3D scene: iOS Safari drops such scenes.
                The scene is scaled in 3D itself (scale3d + a scaled perspective gives the same picture). */}
            <div className="designer-persp" style={{ width: 840 * scale, height: 520 * scale, perspective: 1500 * scale }}>
              <div
                className={`designer-scene ${flat ? 'is-flat' : ''}`}
                style={{
                  width: SCENE_W,
                  height: SCENE_H,
                  left: `calc(50% - ${SCENE_W / 2}px)`,
                  top: `calc(50% - ${SCENE_H / 2}px)`,
                  transform: flat
                    ? `scale(${scale * 0.9})`
                    : `scale3d(${scale}, ${scale}, ${scale}) rotateX(${tilt}deg) rotateZ(${rot}deg)`,
                }}
              >
                <div className="designer-ground" />
                {ROOMS.map((r) => {
                  const on = r.id === room;
                  const devices = r.ideas.filter((s) => picked.has(key(r.id, s)));
                  return (
                    <div
                      key={r.id}
                      className={`designer-room ${on ? 'is-on' : ''} ${r.outdoor ? 'is-out' : ''}`}
                      style={{ left: r.x, top: r.y, width: r.w, height: r.h }}
                      onClick={() => choose(r.id)}
                      data-room={r.id}
                    >
                      {!r.outdoor && !flat && (
                        <>
                          <div className="designer-wall" style={{ width: r.w, height: WALL, transform: `rotateX(90deg)` }} />
                          <div
                            className="designer-wall is-side"
                            style={{ width: r.h, height: WALL, transform: `rotateZ(90deg) rotateX(90deg)` }}
                          />
                        </>
                      )}
                      <span className="designer-label" style={label}>
                        {t(`designer.rooms.${r.id}` as TKey)}
                      </span>
                      <div className="designer-devices">
                        {devices.map((s, i) => (
                          <span
                            key={s}
                            className="designer-pin"
                            style={{
                              left: 26 + ((i * 58) % Math.max(60, r.w - 52)),
                              top: r.h - 44 - Math.floor((i * 58) / Math.max(60, r.w - 52)) * 48,
                            }}
                          >
                            <span className="designer-pin-in" style={billboard}>
                              <ServiceIcon slug={s} className="size-4" />
                            </span>
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="absolute end-3 top-3 flex gap-1 rounded-full border border-line bg-surface/90 p-1 shadow-sm">
              {(['3d', 'plan'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={view === v}
                  className={`rounded-full px-3 py-1 text-xs font-bold ${view === v ? 'bg-brand-700 text-white' : 'text-muted'}`}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => setView(v)}
                  data-designer-view={v}
                >
                  {t(v === '3d' ? 'designer.view3d' : 'designer.viewPlan')}
                </button>
              ))}
            </div>
            <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-xs text-muted">
              <Box className="me-1 inline size-3.5" aria-hidden="true" />
              {t('designer.hint')}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 border-t border-line p-3" role="tablist" aria-label={t('designer.roomsLabel')}>
            {ROOMS.map((r) => {
              const n = r.ideas.filter((s) => picked.has(key(r.id, s))).length;
              return (
                <button
                  key={r.id}
                  type="button"
                  role="tab"
                  aria-selected={r.id === room}
                  className={`btn btn-sm ${r.id === room ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setRoom(r.id)}
                  data-room-tab={r.id}
                >
                  {t(`designer.rooms.${r.id}` as TKey)}
                  {n > 0 && <span className="rounded-full bg-white/25 px-1.5 text-xs">{n}</span>}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <div className="card p-5" data-designer-room>
            <h2 className="font-heading text-lg font-extrabold text-heading">{t(`designer.rooms.${room}` as TKey)}</h2>
            <p className="mt-1 text-sm text-muted">{t('designer.roomHint')}</p>
            <ul className="m-0 mt-3 list-none space-y-2 p-0">
              {ideas.map((slug) => {
                const s = getService(slug)!;
                const on = picked.has(key(room, slug));
                return (
                  <li key={slug}>
                    <button
                      type="button"
                      className={`flex w-full items-center gap-3 rounded-xl border p-3 text-start transition ${on ? 'border-brand-500 bg-brand-100/60' : 'border-line hover:border-brand-500'}`}
                      aria-pressed={on}
                      onClick={() => toggle(room, slug)}
                      data-designer-idea={slug}
                    >
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-100 text-brand-700">
                        <ServiceIcon slug={slug} className="size-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-heading">{loc(s.title)}</span>
                        <span className="block text-xs text-muted">{omr(s.price)}</span>
                      </span>
                      {on ? (
                        <Check className="size-5 text-success" aria-hidden="true" />
                      ) : (
                        <Plus className="size-5 text-muted" aria-hidden="true" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="card p-5" data-designer-plan>
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-lg font-extrabold text-heading">{t('designer.planTitle')}</h2>
              {picked.size > 0 && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPicked(new Set())}>
                  <RotateCcw className="size-4" aria-hidden="true" />
                  {t('designer.reset')}
                </button>
              )}
            </div>
            {plan.items.length === 0 ? (
              <p className="mt-2 text-sm text-muted">{t('designer.empty')}</p>
            ) : (
              <>
                <ul className="m-0 mt-3 list-none divide-y divide-line p-0">
                  {plan.items.map((s) => (
                    <li key={s.slug} className="flex items-center gap-2 py-2 text-sm">
                      <span className="min-w-0 flex-1">
                        <Link to={`/services/${s.slug}`} className="font-semibold text-heading hover:underline">
                          {loc(s.title)}
                        </Link>
                        <span className="block text-xs text-muted">{roomsWith(s.slug).join(' · ')}</span>
                      </span>
                      <span className="font-semibold">{omr(s.price)}</span>
                      <ButtonLink to={`/book/${s.slug}`} variant="ghost" size="sm" aria-label={t('designer.book')}>
                        <CalendarPlus className="size-4" aria-hidden="true" />
                      </ButtonLink>
                    </li>
                  ))}
                </ul>
                {plan.pkg && (
                  <p className="mt-3 flex items-start gap-2 rounded-xl bg-gold/15 p-3 text-sm" data-designer-pkg>
                    <Sparkles className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
                    <span>{t('designer.packageNote', { name: loc(STARTER_PACKAGE.title), save: omr(plan.pkgSave) })}</span>
                  </p>
                )}
                <p className="mt-3 flex items-baseline justify-between border-t border-line pt-3">
                  <span className="font-semibold">{t('designer.total')}</span>
                  <span className="font-heading text-2xl font-extrabold text-heading" data-designer-total>
                    {omr(plan.total)}
                  </span>
                </p>
                <p className="mt-1 text-xs text-muted">{t('designer.note')}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {plan.pkg && (
                    <ButtonLink to={`/book/${STARTER_PACKAGE.slug}`} size="sm">
                      {t('designer.bookPackage')}
                    </ButtonLink>
                  )}
                  <ExternalButton href={whatsappLink(waText)} variant="secondary" size="sm">
                    <MessageCircle className="size-4" aria-hidden="true" />
                    {t('designer.whatsapp')}
                  </ExternalButton>
                </div>
              </>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
