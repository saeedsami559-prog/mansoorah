import { hush, preloadVoice, speak } from './voice';

/**
 * Mansoor as a guide (the idea of the Smart Plant Pot's Minty): there is ONE Mansoor, the round button at the corner.
 * While guiding, that same button flies next to the part being explained, a green spotlight frames that part and
 * the rest of the page dims a little, Mansoor says the line in a speech bubble (and aloud), and at the end he flies
 * back to his corner. The judges' tour and the chat both use this.
 */
export interface GuideState {
  /** true while Mansoor is out of his corner */
  active: boolean;
  /** the part being explained (spotlit), if any */
  target: Element | null;
  /** the line in Mansoor's speech bubble */
  text: string | null;
}

let state: GuideState = { active: false, target: null, text: null };
const subs = new Set<() => void>();

export const guideState = () => state;
export function subscribeGuide(fn: () => void) {
  subs.add(fn);
  return () => {
    subs.delete(fn);
  };
}
function set(next: Partial<GuideState>) {
  state = { ...state, ...next };
  subs.forEach((f) => f());
}

export const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

const visible = (n: Element) => n.getClientRects().length > 0;
/**
 * The first visible match for `sel`, waiting a little for the page to render it. A list "a, b" is tried in order of
 * preference (a first), not in page order.
 */
export async function findTarget(sel: string | undefined, tries = 20, fallback?: string): Promise<Element | null> {
  if (!sel) return null;
  const split = (s: string) =>
    s
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
  const parts = split(sel);
  const backup = fallback ? split(fallback) : [];
  for (let i = 0; i < tries; i++) {
    // After a short wait (~0.6 s), a missing part (e.g. no bookings on this account) gives way to the page's own
    // fallback, so Mansoor never stands silent searching for it.
    for (const p of i >= 4 ? [...parts, ...backup] : parts) {
      const el = [...document.querySelectorAll(p)].find(visible);
      if (el) return el;
    }
    await wait(150);
  }
  return null;
}

/** Scroll el into view (below the tour bar) and give the scroll time to settle. */
export async function bringIntoView(el: Element) {
  const r = el.getBoundingClientRect();
  const top = 140;
  const bottom = window.innerHeight - (window.innerWidth < 1024 ? 200 : 40);
  if (r.top >= top && r.bottom <= bottom) return;
  el.scrollIntoView({
    block: r.height > window.innerHeight * 0.55 ? 'start' : 'center',
    behavior: reducedMotion() ? 'auto' : 'smooth',
  });
  await wait(reducedMotion() ? 0 : 520);
}

/** Mansoor flies to el (or stays where he is with no el) and shows `text` in his bubble. */
export function guideTo(el: Element | null, text: string | null) {
  set({ active: true, target: el, text });
}
/** The bubble's text only (Mansoor stays put). */
export function guideSay(text: string | null) {
  set({ text });
}
/** Resolves when Mansoor has landed after a flight (the launcher sends `mansoor-landed`), at the latest after `max` ms. */
export function untilLanded(max = 1700): Promise<void> {
  return new Promise((done) => {
    const t = window.setTimeout(finish, max);
    function finish() {
      window.clearTimeout(t);
      window.removeEventListener('mansoor-landed', finish);
      done();
    }
    window.addEventListener('mansoor-landed', finish);
  });
}

/**
 * Fly to el, then say `text`: the bubble shows "…" during the flight and the words appear together with the voice
 * (or are typed out when the voice is off). Resolves when the line has been said. `alive()` false stops it.
 */
export async function flyAndSay(
  el: Element | null,
  text: string,
  lang: 'en' | 'ar',
  voice: boolean,
  alive: () => boolean,
): Promise<void> {
  // No flight (no part, or the same part as the last line): nothing to wait for before speaking.
  const flies = !!el && el !== state.target;
  const landed = flies ? untilLanded() : Promise.resolve();
  const ready = voice ? preloadVoice(text, lang) : Promise.resolve();
  guideTo(el, '…');
  await landed;
  await Promise.race([ready, wait(6000)]);
  if (!alive()) return;
  // the whole sentence appears at once, the moment he starts speaking (like the Smart Plant Pot)
  if (voice) {
    await new Promise<void>((done) => void speak(text, lang, done, () => alive() && guideSay(text)));
    if (alive()) guideSay(text);
    return;
  }
  guideSay(text);
  await wait(Math.max(3500, text.length * 60));
}

/** Back to the corner. */
export function guideHome() {
  set({ active: false, target: null, text: null });
}

let run = 0;
/**
 * A short presentation outside the tour (used by the chat after it opens a page): Mansoor flies to the target, says
 * the line, then goes home. A new call, or any guideHome(), cancels the previous one.
 */
export async function presentOnce(sel: string, text: string, lang: 'en' | 'ar', voice: boolean, path?: string) {
  const my = ++run;
  // wait for the new page (so the old page's heading is never picked)
  for (let i = 0; path && i < 40 && !window.location.pathname.endsWith(path); i++) await wait(100);
  await wait(250);
  if (my !== run) return;
  const el = await findTarget(sel);
  if (my !== run) return;
  if (el) await bringIntoView(el);
  if (my !== run) return;
  await flyAndSay(el, text, lang, voice, () => my === run);
  if (my !== run) return;
  await wait(700);
  if (my === run) guideHome();
}
/** Stop a chat presentation. `home` false keeps Mansoor where he is (the tour takes over from there). */
export function cancelPresent(home = true) {
  run++;
  if (!home) return;
  hush();
  guideHome();
}
