// Visual QA helper: Smart Home Explorer with three devices added, by day and by night.
import { chromium } from 'playwright';
const base = process.argv[2] ?? 'http://localhost:4173/mansoorah';
const b = await chromium.launch();
for (const [lang, width, hour] of [
  ['en', 1440, 11],
  ['ar', 390, 21],
]) {
  const p = await b.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
  await p.addInitScript((l) => localStorage.setItem('mansoorah.v1.lang', l), lang);
  await p.goto(`${base}/explore`, { waitUntil: 'networkidle' });
  for (const slug of ['smart-door-lock', 'iot-hub', 'smart-lighting']) {
    await p.locator(`[data-device="${slug}"]`).click();
    await p.locator('[data-toggle-basket]').click();
  }
  await p.locator('#ex-hour').fill(String(hour));
  await p.waitForTimeout(200);
  await p.screenshot({ path: `docs/screenshots/explore-plan-${lang}-${width}.png`, fullPage: true });
  await p.close();
}
await b.close();
console.log('explore screenshots written');
