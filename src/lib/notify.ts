import { useEffect, useState } from 'react';
import { readJSON, writeJSON } from './storage';
import { subscribePush } from './push';

/** Booking alerts on this device (system notifications through the service worker). */
export type NotifyState = 'unsupported' | 'off' | 'on' | 'denied';

const KEY = 'notify';
const listeners = new Set<() => void>();

export function notifyState(): NotifyState {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  return Notification.permission === 'granted' && readJSON<boolean>(KEY, false) ? 'on' : 'off';
}

export async function enableNotify(): Promise<NotifyState> {
  if (notifyState() === 'unsupported') return 'unsupported';
  const p = await Notification.requestPermission();
  writeJSON(KEY, p === 'granted');
  if (p === 'granted') void subscribePush();
  listeners.forEach((l) => l());
  return notifyState();
}

export function disableNotify(): void {
  writeJSON(KEY, false);
  listeners.forEach((l) => l());
}

/** Shows an alert if the person turned alerts on; tapping it opens `path` inside the site. */
export async function notify(title: string, body: string, path = 'bookings'): Promise<void> {
  if (notifyState() !== 'on') return;
  const url = `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;
  const icon = `${import.meta.env.BASE_URL}brand/icon-192.png`;
  const opts: NotificationOptions = { body, icon, badge: icon, tag: `mansoorah-${path}`, data: { url } };
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) return void (await reg.showNotification(title, opts));
  } catch {
    /* fall back below */
  }
  try {
    const n = new Notification(title, opts);
    n.onclick = () => {
      window.focus();
      window.location.href = url;
    };
  } catch {
    /* some mobile browsers only allow service-worker alerts */
  }
}

export function useNotifyState(): NotifyState {
  const [s, setS] = useState<NotifyState>(() => notifyState());
  useEffect(() => {
    const l = () => setS(notifyState());
    listeners.add(l);
    return () => void listeners.delete(l);
  }, []);
  return s;
}
