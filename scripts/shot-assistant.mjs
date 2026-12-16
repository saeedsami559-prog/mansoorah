// Visual QA helper: screenshots of the open assistant (EN/AR) at phone and desktop widths → docs/screenshots/
import { chromium } from 'playwright';
const base = process.argv[2] ?? 'http://localhost:4173/mansoorah';
const b = await chromium.launch();
for (const [lang, q] of [
  ['en', 'My Wi-Fi is weak upstairs'],
  ['ar', 'كم سعر تركيب القفل الذكي؟'],
]) {
  for (const width of [390, 1440]) {
    const p = await b.newPage({ viewport: { width, height: 844 }, reducedMotion: 'reduce' });
    await p.addInitScript((l) => localStorage.setItem('mansoorah.v1.lang', l), lang);
    await p.goto(`${base}/`, { waitUntil: 'networkidle' });
    await p.getByTestId('assistant-launcher').click();
    await p.locator('#assistant-input').fill(q);
    await p.keyboard.press('Enter');
    await p.locator('[data-msg="assistant"]').waitFor();
    await p.waitForTimeout(300);
    await p.screenshot({ path: `docs/screenshots/assistant-${lang}-${width}.png` });
    await p.close();
  }
}
await b.close();
console.log('assistant screenshots written');
