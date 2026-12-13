// Makes the social share images (1200x630): a branded card for every page listed in
// src/content/shareCards.js, plus the default card, screenshotted from HTML in headless
// chromium with the site's own fonts.
// Run: node scripts/make-og-image.mjs   → writes public/og/<page>.jpg and public/og-default.png
import { chromium } from 'playwright-core';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { CARD_SIZE, SHARE_CARDS } from '../src/content/shareCards.js';

const root = new URL('../public/', import.meta.url);
const font = (file) => `url(data:font/woff2;base64,${readFileSync(new URL(`fonts/${file}`, root)).toString('base64')}) format('woff2')`;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const card = ({ label, line }) => `<!doctype html><html><head><meta charset="utf-8">
<style>
  @font-face { font-family: 'Manrope'; font-weight: 800; src: ${font('manrope-normal-latin.woff2')}; }
  @font-face { font-family: 'DM Sans'; font-weight: 500; src: ${font('dm-sans-normal-latin.woff2')}; }
  * { margin: 0; box-sizing: border-box; }
  body { width: 1200px; height: 630px; background: #0c1218; font-family: 'Manrope', sans-serif;
         display: flex; flex-direction: column; justify-content: space-between; padding: 72px 80px; overflow: hidden; }
  .top { display: flex; align-items: flex-end; gap: 26px; font-family: 'DM Sans', sans-serif; color: #f5825f; font-size: 30px; line-height: 1; }
  .bars { display: flex; gap: 10px; align-items: flex-end; height: 54px; }
  .bars i { display: block; width: 13px; border-radius: 4px; background: #f5825f; }
  .bars i:nth-child(1) { height: 34px; opacity: .75; }
  .bars i:nth-child(2) { height: 54px; }
  .bars i:nth-child(3) { height: 44px; opacity: .9; }
  h1 { color: #ffffff; font-size: 78px; line-height: 1.08; letter-spacing: -0.02em; max-width: 1000px; text-wrap: balance; }
  h1 em { font-style: normal; color: #f5825f; }
  .foot { display: flex; justify-content: space-between; align-items: center; font-family: 'DM Sans', sans-serif; }
  .wordmark { color: #fff; font-size: 34px; font-weight: 500; letter-spacing: .01em; }
  .wordmark span { color: #8a94a1; font-weight: 500; letter-spacing: .22em; font-size: 26px; margin-left: 8px; }
  .url { color: #8a94a1; font-size: 26px; }
  .glow { position: fixed; right: -220px; top: -220px; width: 640px; height: 640px; border-radius: 50%;
          background: radial-gradient(circle, rgba(245,130,95,.28), transparent 65%); }
</style></head><body>
  <div class="glow"></div>
  <div class="top"><div class="bars"><i></i><i></i><i></i></div>${label === 'Proxa Labs' ? '' : esc(label)}</div>
  <h1>${esc(line).replace(/\*(.+?)\*/g, '<em>$1</em>')}</h1>
  <div class="foot"><div class="wordmark">Proxa<span>LABS</span></div><div class="url">www.proxalabs.com</div></div>
</body></html>`;

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const page = await browser.newPage({ viewport: CARD_SIZE });
const make = async (data, file, options) => {
  await page.setContent(card(data));
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: fileURLToPath(new URL(file, root)), ...options });
  console.log('wrote', `public/${file}`);
};

mkdirSync(new URL('og/', root), { recursive: true });
for (const [id, data] of Object.entries(SHARE_CARDS)) await make(data, `og/${id}.jpg`, { type: 'jpeg', quality: 88 });
await make(SHARE_CARDS.home, 'og-default.png', { type: 'png' });
await browser.close();
