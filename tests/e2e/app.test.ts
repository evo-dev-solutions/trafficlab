import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright';
import type { Server } from 'node:http';
import { launch, startServer } from './harness';

let server: Server;
let base: string;
let browser: Browser;

before(async () => {
  const s = await startServer();
  server = s.server;
  base = s.url;
  browser = await launch();
});

after(async () => {
  await browser?.close();
  server?.close();
});

async function open(): Promise<{ page: Page; errors: string[] }> {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.addInitScript(() => localStorage.setItem('trafficlab:onboarded', '1'));
  await page.goto(base);
  await page.waitForSelector('body[data-ready="true"]', { timeout: 15000 });
  return { page, errors };
}

test('boots with a city and no errors', async () => {
  const { page, errors } = await open();
  assert.equal(await page.textContent('dd[data-key="m_time"]'), '0');
  assert.deepEqual(errors, []);
  await page.close();
});

test('stepping advances the clock and cars enter', async () => {
  const { page } = await open();
  for (let i = 0; i < 40; i++) await page.click('#step');
  assert.equal(await page.textContent('dd[data-key="m_time"]'), '40');
  assert.ok(
    Number(await page.textContent('dd[data-key="m_inCity"]')) + Number(await page.textContent('dd[data-key="m_finished"]')) > 0,
  );
  await page.close();
});

test('the comparison reports both strategies', async () => {
  const { page } = await open();
  await page.click('#compare');
  assert.match((await page.textContent('#compare-result')) ?? '', /Fixed: \d+ cars finished, adaptive: \d+ cars finished\./);
  await page.close();
});

test('the French switch translates the page and persists', async () => {
  const { page } = await open();
  await page.click('#lang');
  assert.equal(await page.getAttribute('html', 'lang'), 'fr');
  assert.match((await page.textContent('#s-compare')) ?? '', /Comparer/);
  await page.reload();
  await page.waitForSelector('body[data-ready="true"]');
  assert.equal(await page.getAttribute('html', 'lang'), 'fr');
  await page.close();
});
