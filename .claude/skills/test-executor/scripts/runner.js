#!/usr/bin/env node
// Runs Toolshop test scenarios in a real browser, one fresh browser context per scenario.
// Usage: node runner.js --scenarios <file.js> [--only TS-01,TS-05] [--allow-writes] [--out <dir>] [--headed]
// The scenarios file exports an array of { id, title, writes, timeout?, context?, run: async (t) => {} }.
// Screenshots: <out>/<TS-xx-title>/NN-<step>.png (NN-FAIL-... on failure). Results: <out>/results.json
const fs = require('fs');
const path = require('path');

function loadPlaywright() {
  const tries = [process.env.PLAYWRIGHT_MODULE, '/home/murry/WorkSpace/vibe_testing/gh/ship-app/node_modules/@playwright/test', '@playwright/test', 'playwright'];
  for (const m of tries.filter(Boolean)) { try { return require(m); } catch (_) { /* next */ } }
  throw new Error('Playwright not found: set PLAYWRIGHT_MODULE to its path');
}
const { chromium, selectors, expect } = loadPlaywright();

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const scenariosFile = opt('--scenarios');
if (!scenariosFile) { console.error('Missing --scenarios <file.js>'); process.exit(2); }
const only = (opt('--only') || '').split(',').map((s) => s.trim()).filter(Boolean);
const allowWrites = args.includes('--allow-writes');
const stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
const outDir = opt('--out') || path.join('/tmp/test-executor', stamp);
const BASE = process.env.BASE_URL || 'https://practicesoftwaretesting.com';
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);

function chromePath() {
  const root = path.join(process.env.HOME || '', '.cache/ms-playwright');
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  try {
    const dirs = fs.readdirSync(root).filter((d) => /^chromium-\d+$/.test(d)).sort().reverse();
    for (const d of dirs) { const p = path.join(root, d, 'chrome-linux64/chrome'); if (fs.existsSync(p)) return p; }
  } catch (_) { /* default */ }
  return undefined;
}

class SkipError extends Error {}

(async () => {
  const scenarios = require(path.resolve(scenariosFile)).filter((s) => !only.length || only.includes(s.id));
  fs.mkdirSync(outDir, { recursive: true });
  selectors.setTestIdAttribute('data-test');
  const browser = await chromium.launch({ executablePath: chromePath(), headless: !args.includes('--headed') });
  const results = [];

  for (const sc of scenarios) {
    const folder = path.join(outDir, `${sc.id}-${slug(sc.title)}`);
    const started = Date.now();
    const rec = { id: sc.id, title: sc.title, status: 'Pass', detail: '', seconds: 0, folder };
    if (sc.writes && !allowWrites) {
      rec.status = 'Skipped'; rec.detail = 'Changes shared data: run with --allow-writes after approval';
      results.push(rec); console.log(`SKIP ${sc.id} ${sc.title}`); continue;
    }
    fs.mkdirSync(folder, { recursive: true });
    const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1400, height: 1000 }, ...(sc.context || {}) });
    const page = await ctx.newPage();
    page.setDefaultTimeout(15000);
    let n = 0; const notes = [];
    const shot = async (name) => { n += 1; await page.screenshot({ path: path.join(folder, `${String(n).padStart(2, '0')}-${slug(name)}.png`), fullPage: false }).catch(() => {}); };
    const t = {
      page, ctx, expect, base: BASE,
      toast: page.locator('#toast-container'),
      note: (m) => notes.push(m),
      skip: (reason) => { throw new SkipError(reason); },
      shot,
      async step(name, fn) {
        try { await fn(); await shot(name); }
        catch (e) {
          if (e instanceof SkipError) throw e;
          n += 1;
          await page.screenshot({ path: path.join(folder, `${String(n).padStart(2, '0')}-FAIL-${slug(name)}.png`) }).catch(() => {});
          e.message = `Step "${name}": ${e.message}`; throw e;
        }
      },
      async login(email, password) {
        await page.goto('/auth/login');
        await page.getByTestId('email').fill(email);
        await page.getByTestId('password').fill(password);
        await page.getByTestId('login-submit').click();
        await page.getByTestId('nav-menu').waitFor();
      },
    };
    try {
      await Promise.race([sc.run(t), new Promise((_, rej) => setTimeout(() => rej(new Error(`Timed out after ${(sc.timeout || 120000) / 1000} s`)), sc.timeout || 120000))]);
      rec.detail = notes.join('; ');
    } catch (e) {
      if (e instanceof SkipError) { rec.status = 'Skipped'; rec.detail = e.message; }
      else { rec.status = 'Fail'; rec.detail = e.message.split('\n')[0].slice(0, 300); }
    }
    rec.seconds = Math.round((Date.now() - started) / 1000);
    results.push(rec);
    console.log(`${rec.status.toUpperCase().padEnd(4)} ${sc.id} ${sc.title}${rec.detail ? ' | ' + rec.detail : ''}`);
    await ctx.close();
  }
  await browser.close();
  fs.writeFileSync(path.join(outDir, 'results.json'), JSON.stringify(results, null, 2));
  const count = (s) => results.filter((r) => r.status === s).length;
  console.log(`\nResults: ${outDir}/results.json | Pass ${count('Pass')} | Fail ${count('Fail')} | Skipped ${count('Skipped')}`);
})().catch((e) => { console.error(e); process.exit(1); });
