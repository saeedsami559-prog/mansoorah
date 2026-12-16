// Screenshots of the installed app for the /app page and the manifest's install window.
// Needs a running preview: npm run build && npm run preview, then: node scripts/app-screens.mjs
import { chromium } from 'playwright';

const URL = process.env.URL ?? 'http://localhost:4173/mansoorah/?app=1';
const OUT = 'public/brand/screens';
const browser = await chromium.launch();
for (const lang of ['en', 'ar']) {
  for (const [name, viewport, scale] of [
    ['phone', { width: 390, height: 844 }, 2],
    ['tablet', { width: 1180, height: 820 }, 1],
  ]) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: scale, hasTouch: true });
    await page.addInitScript((l) => {
      localStorage.setItem('mansoorah.v1.lang', l);
      localStorage.setItem('mansoorah.v1.theme', 'light');
    }, lang);
    await page.goto(URL, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-app-home]');
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/${name}-${lang}.png` });
    await page.close();
  }
}
await browser.close();
console.log('app screens written');
