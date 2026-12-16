import { useSyncExternalStore } from 'react';

/**
 * "Install the app", as in the team's Smart Plant Pot: Mansoorah is a web app (manifest + service worker), so it
 * installs straight from the site on every device, with no app store.
 *  - Chrome / Edge / Samsung Internet (Android, Windows, Mac, ChromeOS): one tap opens the browser's install window;
 *  - iPhone / iPad (no install prompt there): the sheet shows the Safari steps (or Chrome / Edge on iOS);
 *  - a link opened inside another app (WhatsApp, Instagram...): open it in the browser first;
 *  - Firefox on a computer cannot install web apps: it says so plainly.
 * When the site runs from the home screen ("standalone"), <html> gets the class `is-app` and the whole site turns
 * into the app layout. `?app=1` previews the app layout in a normal browser tab.
 */
export type Device = 'iphone' | 'ipad' | 'android' | 'desktop';
export type Way = 'prompt' | 'iosSafari' | 'iosOther' | 'android' | 'desktop' | 'firefox' | 'inApp' | 'installed';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const nav = typeof navigator !== 'undefined' ? navigator : undefined;
const ua = nav?.userAgent ?? '';
const touchMac = nav?.platform === 'MacIntel' && (nav?.maxTouchPoints ?? 0) > 1; // iPadOS reports a Mac
const ipad = /ipad/i.test(ua) || touchMac;
const ios = /iphone|ipod/i.test(ua) || ipad;
const android = /android/i.test(ua);
const inApp = /FBAN|FBAV|Instagram|Line\/|Snapchat|TikTok|WhatsApp|GSA\//i.test(ua) || (android && /; wv\)/.test(ua));
const iosSafari = ios && /safari/i.test(ua) && !/crios|fxios|edgios|opios/i.test(ua) && !inApp;
const firefoxDesktop = /firefox/i.test(ua) && !ios && !android;

export const device: Device = ipad ? 'ipad' : ios ? 'iphone' : android ? 'android' : 'desktop';
export const isPhone = ios || android;

const KEY = 'mansoorah.v1.installed';
const store = (v?: string) => {
  try {
    if (v === undefined) return localStorage.getItem(KEY);
    localStorage.setItem(KEY, v);
  } catch {
    /* private mode */
  }
  return null;
};

/** Running from the home screen (or the ?app=1 preview). */
export function standalone(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (new URLSearchParams(location.search).get('app') === '1') sessionStorage.setItem('mansoorah.v1.appPreview', '1');
    if (sessionStorage.getItem('mansoorah.v1.appPreview') === '1') return true;
  } catch {
    /* ignore */
  }
  return (
    matchMedia('(display-mode: standalone)').matches ||
    matchMedia('(display-mode: minimal-ui)').matches ||
    matchMedia('(display-mode: window-controls-overlay)').matches ||
    (nav as Navigator & { standalone?: boolean })?.standalone === true
  );
}

let deferred: BeforeInstallPromptEvent | null = null;
let sheetOpen = false;
let version = 0;
const subs = new Set<() => void>();
const emit = () => {
  version++;
  if (typeof document !== 'undefined') document.documentElement.classList.toggle('is-app', standalone());
  subs.forEach((f) => f());
};

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as BeforeInstallPromptEvent;
    store('0'); // offered again: not installed (any more)
    emit();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    store('1');
    sheetOpen = false;
    emit();
    window.dispatchEvent(new CustomEvent('mansoorah-installed'));
  });
  matchMedia('(display-mode: standalone)').addEventListener?.('change', emit);
  document.documentElement.classList.toggle('is-app', standalone());
}

/** Installed (or opened as the app): the install buttons hide. */
export const installed = () => standalone() || (store() === '1' && !deferred);

/** Which install steps this browser needs. */
export function way(): Way {
  if (installed()) return 'installed';
  if (deferred) return 'prompt';
  if (inApp) return 'inApp';
  if (iosSafari) return 'iosSafari';
  if (ios) return 'iosOther';
  if (android) return 'android';
  if (firefoxDesktop) return 'firefox';
  return 'desktop';
}

export function openInstall() {
  sheetOpen = true;
  emit();
}
export function closeInstall() {
  sheetOpen = false;
  emit();
}

/** The browser's own install window; false when it has none to offer (then show the steps). */
export async function promptInstall(): Promise<boolean> {
  const e = deferred;
  if (!e) return false;
  deferred = null;
  try {
    await e.prompt();
    const choice = await e.userChoice;
    if (choice.outcome === 'accepted') {
      store('1');
      sheetOpen = false;
    }
  } catch {
    /* fall back to the steps */
  }
  emit();
  return true;
}

/** Install button: one tap installs where the browser can, else opens the sheet with the steps. */
export async function install() {
  if (!(await promptInstall())) openInstall();
}

const subscribe = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};

export function useInstall() {
  useSyncExternalStore(
    subscribe,
    () => version,
    () => 0,
  );
  return { way: way(), installed: installed(), app: standalone(), open: sheetOpen, device };
}
