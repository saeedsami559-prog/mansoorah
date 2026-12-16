import { useEffect, useRef, useState } from 'react';
import type { Map as LMap, CircleMarker, Polyline } from 'leaflet';
import 'leaflet/dist/leaflet.css';

/** An approximate drive through Muscat (Ruwi → Al Qurum → Al Khuwair). Simulated, not live GPS. */
export const MUSCAT_ROUTE: [number, number][] = [
  [23.5872, 58.5439],
  [23.5925, 58.5352],
  [23.5986, 58.5241],
  [23.6043, 58.5083],
  [23.6098, 58.4951],
  [23.6127, 58.4862],
  [23.6101, 58.4738],
  [23.6062, 58.4615],
  [23.6017, 58.4493],
  [23.5978, 58.4381],
  [23.5957, 58.4316],
];

function along(route: [number, number][], p: number): [number, number] {
  const seg: number[] = [];
  let total = 0;
  for (let i = 1; i < route.length; i++) {
    const d = Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]);
    seg.push(d);
    total += d;
  }
  let left = Math.min(1, Math.max(0, p)) * total;
  for (let i = 0; i < seg.length; i++) {
    if (left <= seg[i] || i === seg.length - 1) {
      const f = seg[i] ? Math.min(1, left / seg[i]) : 0;
      const [a, b] = [route[i], route[i + 1]];
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    }
    left -= seg[i];
  }
  return route[route.length - 1];
}

/** OpenStreetMap view of the simulated trip. Calls onFail if the tiles cannot load (offline), so the page can fall back. */
export default function RealMap({ progress, label, onFail }: { progress: number; label: string; onFail: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<LMap | null>(null);
  const tech = useRef<CircleMarker | null>(null);
  const done = useRef<Polyline | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void import('leaflet').then((L) => {
      if (cancelled || !box.current) return;
      const m = L.map(box.current, { zoomControl: true, attributionControl: true, scrollWheelZoom: false });
      const tiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
      }).addTo(m);
      let errors = 0;
      tiles.on('tileerror', () => {
        if (++errors > 6) onFail();
      });
      const brand = getComputedStyle(document.documentElement).getPropertyValue('--brand-500').trim() || '#2563eb';
      L.polyline(MUSCAT_ROUTE, { color: brand, weight: 5, opacity: 0.3 }).addTo(m);
      done.current = L.polyline([MUSCAT_ROUTE[0]], { color: brand, weight: 5 }).addTo(m);
      L.circleMarker(MUSCAT_ROUTE[MUSCAT_ROUTE.length - 1], {
        radius: 10,
        color: '#ffffff',
        weight: 3,
        fillColor: '#D4A84B',
        fillOpacity: 1,
      }).addTo(m);
      tech.current = L.circleMarker(MUSCAT_ROUTE[0], {
        radius: 9,
        color: '#ffffff',
        weight: 3,
        fillColor: brand,
        fillOpacity: 1,
      }).addTo(m);
      m.fitBounds(L.latLngBounds(MUSCAT_ROUTE), { padding: [28, 28] });
      map.current = m;
      setReady(true);
    });
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!ready || !tech.current || !done.current) return;
    const at = along(MUSCAT_ROUTE, progress);
    tech.current.setLatLng(at);
    const n = Math.max(1, Math.floor(progress * (MUSCAT_ROUTE.length - 1)) + 1);
    done.current.setLatLngs([...MUSCAT_ROUTE.slice(0, n), at]);
  }, [progress, ready]);

  return <div ref={box} className="real-map h-[320px] w-full sm:h-[380px]" role="img" aria-label={label} data-real-map />;
}
