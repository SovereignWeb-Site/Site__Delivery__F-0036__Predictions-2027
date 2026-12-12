// Delivery sites (design pass 1, cl-1.design pass-1.md item 15): no page may scroll sideways on a phone.
// Renders each page with Playwright (as build.mjs does for the share card) at phone widths and reports any page
// whose document is wider than the screen (document.documentElement.scrollWidth > clientWidth).
// Usage:  node width.mjs <site-dir> [<page.html> ...]   (default: every .html file directly in <site-dir>)
// Exits 1 on a page that scrolls sideways; without Playwright it warns and passes (check.mjs says so too).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

export const WIDTHS = [320, 375, 390];
export async function pageWidths(files, widths = WIDTHS) {
  let pw;
  try { const req = createRequire(import.meta.url); try { pw = req('playwright'); } catch { pw = req(req.resolve('playwright', { paths: [process.cwd(), '/usr/lib/node_modules', '/usr/local/lib/node_modules'] })); } }
  catch { return null; }
  const b = await pw.chromium.launch(); const out = [];
  try {
    for (const f of files) for (const w of widths) {
      const p = await b.newPage({ viewport: { width: w, height: 800 }, deviceScaleFactor: 1 });
      await p.goto('file://' + path.resolve(f), { waitUntil: 'load' });
      const r = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
      out.push({ file: f, width: w, ...r, ok: r.sw <= r.cw }); await p.close();
    }
  } finally { await b.close(); }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [site = 'site', ...rest] = process.argv.slice(2);
  const files = rest.length ? rest.map(f => path.resolve(site, f)) : fs.readdirSync(site).filter(f => f.endsWith('.html')).map(f => path.join(site, f));
  const res = await pageWidths(files);
  if (!res) { console.warn('warning: Playwright not found, so page width at phone sizes was not checked'); process.exit(0); }
  const badOnes = res.filter(r => !r.ok);
  for (const r of badOnes) console.error(`${path.relative(site, r.file)}: ${r.sw} px wide at a ${r.width} px screen (scrolls sideways)`);
  if (badOnes.length) process.exit(1);
  console.log(`width: ${files.length} page(s) fit ${WIDTHS.join(', ')} px screens`);
}
