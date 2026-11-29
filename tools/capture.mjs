// Ashfall Duel — playtest + screenshot capture (local tooling, not part of the entry).
// Opens the game in headless Chrome, plays it with real keys, reports page errors,
// then captures the four staged screenshots into screenshots/.
import puppeteer from 'puppeteer';
import { mkdirSync } from 'node:fs';

const base = 'http://localhost:8123';
const outDir = new URL('../screenshots/', import.meta.url).pathname;
mkdirSync(outDir, { recursive: true });

const browser = await puppeteer.launch({
  headless: true,
  args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 720 });
const errors = [];
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push('console: ' + msg.text());
});
page.on('pageerror', (err) => errors.push('pageerror: ' + err.message));

// 1. Live playtest: title -> Enter -> fight with real keys, both players.
await page.goto(base + '/', { waitUntil: 'networkidle0', timeout: 30000 });
await new Promise((r) => setTimeout(r, 800));
await page.keyboard.press('Enter');
await new Promise((r) => setTimeout(r, 500));
const keys = ['KeyD', 'KeyF', 'KeyG', 'ArrowLeft', 'Comma', 'Period', 'KeyA', 'KeyW', 'ArrowUp'];
for (const k of keys) {
  await page.keyboard.down(k);
  await new Promise((r) => setTimeout(r, 120));
  await page.keyboard.up(k);
  await new Promise((r) => setTimeout(r, 120));
}
await new Promise((r) => setTimeout(r, 1500));
const state = await page.evaluate(() => ({
  phase: window.__ashfall ? window.__ashfall.phase : 'n/a',
  round: window.__ashfall ? window.__ashfall.round : 'n/a',
  p1hp: window.__ashfall ? window.__ashfall.p1.health : 'n/a',
  p2hp: window.__ashfall ? window.__ashfall.p2.health : 'n/a',
}));
console.log('playtest state:', JSON.stringify(state));
console.log('playtest errors:', errors.length === 0 ? 'none' : errors.join(' | '));

// 2. Staged screenshots, each a real render of the game's own code.
const shots = [
  { name: '1-clash.jpg', url: `${base}/?shot=clash&seed=7`, wait: 1200 },
  { name: '2-start.jpg', url: `${base}/?shot=start&seed=7`, wait: 1200 },
  { name: '3-ko.jpg', url: `${base}/?shot=ko&seed=7`, wait: 1200 },
  { name: '4-fight.jpg', url: `${base}/?shot=fight&seed=7`, wait: 4200 },
];
for (const s of shots) {
  await page.goto(s.url, { waitUntil: 'networkidle0', timeout: 30000 });
  await new Promise((r) => setTimeout(r, s.wait));
  await page.screenshot({ path: outDir + s.name, type: 'jpeg', quality: 82 });
  console.log('captured', s.name);
}
await browser.close();
console.log('capture done; page errors total:', errors.length);
if (errors.length > 0) console.log(errors.join('\n'));
