// Draws the header images of the articles in src/content/articles: line art on the same dark
// ground as the first article's dial, with the drawing on the right so the title has room, and clear of the edge, which the blog's cards crop.
// Run: node scripts/make-article-images.mjs   → writes public/assets/blog/{guide,research}-*.jpg
import { chromium } from 'playwright-core'
import { fileURLToPath } from 'node:url'

const W = 2000
const H = 1050
const G = 'stroke="#5d625f" stroke-width="6"'
const O = 'stroke="#f5825f" stroke-width="11"'
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
const line = (x1, y1, x2, y2, s = G) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${s}/>`

const WAVE = [40, 90, 150, 70, 190, 260, 130, 220, 100, 170, 60, 110, 40]
const DECAY = 'M1010 700 L1060 420 C1110 560 1150 640 1230 680 L1280 410 C1330 560 1370 635 1450 675 L1500 400 C1550 555 1590 630 1670 670 L1720 395 C1770 550 1810 620 1880 655'

const ART = {
  'guide-ai-roleplay': `
    <path d="M1060 250h470a50 50 0 0 1 50 50v270a50 50 0 0 1-50 50h-330l-90 90v-90h-50a50 50 0 0 1-50-50v-270a50 50 0 0 1 50-50z" ${G}/>
    <path d="M1400 430h430a50 50 0 0 1 50 50v250a50 50 0 0 1-50 50h-40v90l-90-90h-300a50 50 0 0 1-50-50v-250a50 50 0 0 1 50-50z" fill="#2a2e2d" ${G}/>
    ${range(WAVE.length, (i) => line(1110 + i * 55, 530 - WAVE[i] / 2, 1110 + i * 55, 530 + WAVE[i] / 2, O))}`,
  'guide-biopharma-lms': `
    ${range(4, (i) => `<rect x="${1330 - i * 90}" y="${200 + i * 75}" width="540" height="350" rx="26" fill="#2a2e2d" ${G}/>`)}
    <circle cx="1150" cy="530" r="46" ${O}/><path d="M1128 531l16 17 30-34" ${O}/>
    ${range(3, (i) => line(1230, 505 + i * 55, 1530 - i * 70, 505 + i * 55))}${line(1104, 700, 1530, 700)}`,
  'guide-ai-content-mlr': `
    <rect x="1020" y="210" width="380" height="520" rx="22" ${G}/><rect x="1520" y="330" width="360" height="490" rx="22" ${G}/>
    ${range(7, (i) => (i === 3 ? line(1070, 290 + i * 60, 1350, 290 + i * 60, O) : line(1070, 290 + i * 60, i % 3 === 2 ? 1260 : 1350, 290 + i * 60)))}
    ${range(6, (i) => (i === 4 ? line(1570, 410 + i * 62, 1830, 410 + i * 62, O) : line(1570, 410 + i * 62, i % 3 === 1 ? 1740 : 1830, 410 + i * 62)))}
    <path d="M1350 470C1480 470 1440 658 1570 658" stroke="#f5825f" stroke-width="6" stroke-dasharray="2 18"/>`,
  'research-training-retention': `
    ${line(1000, 790, 1890, 790)}${line(1000, 250, 1000, 790)}${range(8, (i) => line(1110 + i * 111, 780, 1110 + i * 111, 800))}
    <path d="${DECAY}" ${G}/><path d="M1010 690C1150 470 1250 400 1400 385S1750 372 1880 368" ${O}/>`,
  'research-eu-ai-act': `
    ${range(12, (i) => `<circle cx="${1450 + 360 * Math.sin((i * Math.PI) / 6)}" cy="${525 - 360 * Math.cos((i * Math.PI) / 6)}" r="15" fill="#5d625f" stroke="none"/>`)}
    <path d="M1330 320h180l70 70v340h-250z" ${G}/><path d="M1510 320v70h70" ${G}/>
    ${range(5, (i) => (i === 2 ? line(1375, 460 + i * 55, 1535, 460 + i * 55, O) : line(1375, 460 + i * 55, i === 4 ? 1460 : 1535, 460 + i * 55)))}`,
}

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
const page = await browser.newPage({ viewport: { width: W, height: H } })
for (const [name, art] of Object.entries(ART)) {
  await page.setContent(`<body style="margin:0;background:#2a2e2d"><svg width="${W}" height="${H}" fill="none" stroke-linecap="round" stroke-linejoin="round"><g transform="translate(1795 525) scale(.8) translate(-1880 -525)">${art}</g></svg></body>`)
  await page.screenshot({ path: fileURLToPath(new URL(`../public/assets/blog/${name}.jpg`, import.meta.url)), type: 'jpeg', quality: 88 })
  console.log('wrote', `public/assets/blog/${name}.jpg`)
}
await browser.close()
