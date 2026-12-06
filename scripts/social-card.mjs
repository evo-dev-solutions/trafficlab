// Renders public/social-card.jpg (1200x630) from the project name, tagline and accent colour (needs Playwright's Chromium or CHROME_PATH).
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const card = JSON.parse(readFileSync(join(root, 'social-card.json'), 'utf8'));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const html = `<!doctype html><html><body style="margin:0;width:1200px;height:630px;display:flex;flex-direction:column;justify-content:center;padding:0 90px;box-sizing:border-box;background:linear-gradient(135deg,#0e1016 0%,#161a22 60%,${card.color} 160%);color:#fff;font-family:system-ui,sans-serif">
<div style="font-size:30px;letter-spacing:4px;text-transform:uppercase;color:${card.color};font-weight:700">Evo Dev Solutions · open source</div>
<div style="font-size:110px;font-weight:800;margin:18px 0 10px">${esc(card.name)}</div>
<div style="font-size:40px;color:#cfd6e4;max-width:1000px;line-height:1.3">${esc(card.tagline)}</div>
<div style="position:absolute;right:90px;bottom:60px;width:120px;height:12px;border-radius:6px;background:${card.color}"></div>
</body></html>`;
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.screenshot({ path: join(root, 'public/social-card.jpg'), type: 'jpeg', quality: 88 });
await browser.close();
console.log('social card written');
