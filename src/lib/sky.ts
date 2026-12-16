/**
 * Sky colours by hour, adapted from the team's Smart Plant Pot scene (static/js/scene.js):
 * night, dawn, day, sunset and dusk blend smoothly as the hour changes.
 */
type RGB = [number, number, number];
const SKY: [number, RGB, RGB][] = [
  [0, [7, 11, 30], [22, 28, 62]],
  [5, [12, 18, 46], [46, 42, 88]],
  [6.5, [66, 88, 160], [250, 172, 132]],
  [8.5, [62, 142, 228], [188, 224, 250]],
  [12, [44, 132, 232], [172, 218, 250]],
  [16.5, [66, 140, 222], [202, 222, 240]],
  [18.5, [78, 76, 150], [250, 150, 102]],
  [20, [22, 26, 68], [82, 56, 102]],
  [21.5, [7, 11, 30], [22, 28, 62]],
  [24, [7, 11, 30], [22, 28, 62]],
];
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mix = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map((i) => Math.round(lerp(a[i], b[i], t))) as RGB;
export const rgb = (c: RGB) => `rgb(${c[0]},${c[1]},${c[2]})`;

export function skyAt(hour: number): { top: RGB; horizon: RGB } {
  const h = ((hour % 24) + 24) % 24;
  for (let i = 0; i < SKY.length - 1; i++) {
    const [h1, t1, b1] = SKY[i];
    const [h2, t2, b2] = SKY[i + 1];
    if (h >= h1 && h <= h2) {
      const t = (h - h1) / (h2 - h1);
      return { top: mix(t1, t2, t), horizon: mix(b1, b2, t) };
    }
  }
  return { top: SKY[0][1], horizon: SKY[0][2] };
}

export const isNight = (hour: number) => hour < 6 || hour >= 18.75;

/** Sun (day) or moon (night) position on an arc across the scene, 0–1 horizontally, 0 (top)–1 (horizon). */
export function skyBody(hour: number): { x: number; y: number; sun: boolean } {
  const sun = !isNight(hour);
  const t = sun ? (hour - 6) / 12.75 : ((hour < 6 ? hour + 24 : hour) - 18.75) / 11.25;
  const c = Math.min(1, Math.max(0, t));
  return { x: 0.08 + c * 0.84, y: 1 - Math.sin(c * Math.PI) * 0.85, sun };
}

/** Current hour in Oman (UTC+4, no daylight saving), as a decimal. */
export function omanHour(now = new Date()): number {
  const h = (now.getUTCHours() + 4) % 24;
  return h + now.getUTCMinutes() / 60;
}
