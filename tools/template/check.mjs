// Delivery sites (F-0024): checks a built delivery site. Forked from Site__Factory templates/delivery-site (critic-passed at eb7c0c1).
// Usage:  node check.mjs <site-dir> [<delivery-dir>]     (default delivery-dir: the parent of site-dir)
// Checks every HTML page: doctype, lang, charset, title, description, Open Graph and Twitter tags (absolute
// URLs); no scripts, no external stylesheets, fonts or embeds; internal links, assets and #anchors resolve;
// images have alt text; one h1 and headings in order; no em dashes outside quoted or verbatim text.
// And the delivery's own rules: the result comes first; the sections come in order; the "awaiting sign-off"
// banner is shown before the first section exactly when sign-off.json is missing.
// Design pass 1 (cl-1.design pass-1.md item 15): no page scrolls sideways at 320, 375 or 390 px (width.mjs, with
// Playwright when it is installed, as for the share card; without it, a warning).
// Exits 1 on any problem. No dependencies.
import fs from 'node:fs';
import path from 'node:path';
import { imageSize } from './imgsize.mjs';
import { pageWidths } from './width.mjs';

const ARGS = process.argv.slice(2).filter(a => !a.startsWith('--'));
const ALLOW_PREVIEW = process.argv.includes('--allow-preview');
const SITE = path.resolve(ARGS[0] || 'site');
const SRC = path.resolve(ARGS[1] || path.dirname(SITE));
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const files = walk(SITE); const pages = files.filter(f => f.endsWith('.html'));
const problems = []; const bad = (f, m) => problems.push(`${path.relative(SITE, f) || f}: ${m}`);
const META = ['description', 'og:type', 'og:title', 'og:description', 'og:url', 'og:image', 'og:image:alt',
  'twitter:card', 'twitter:title', 'twitter:description', 'twitter:image', 'viewport'];
const signed = fs.existsSync(path.join(SRC, 'sign-off.json'));
if (signed) { try { const s = JSON.parse(fs.readFileSync(path.join(SRC, 'sign-off.json'), 'utf8')); if (!s.signed_by || !s.signed_at || !s.source) bad(SITE, 'sign-off.json needs signed_by, signed_at and source (where the signer\'s words are, with the event id)'); } catch { bad(SITE, 'sign-off.json is not valid JSON'); } }

for (const f of pages) {
  const html = fs.readFileSync(f, 'utf8');
  if (!/^<!doctype html>/i.test(html)) bad(f, 'missing <!doctype html>');
  if (!/<html[^>]*\slang="[^"]+"/i.test(html)) bad(f, 'missing lang');
  if (!/<meta charset="utf-8">/i.test(html)) bad(f, 'missing charset');
  if (!/<title>[^<]+<\/title>/i.test(html)) bad(f, 'missing title');
  for (const m of META) {
    const r = html.match(new RegExp(`<meta (?:name|property)="${m.replace(/[.:]/g, '\\$&')}" content="([^"]*)"`, 'i'));
    if (!r || !r[1]) bad(f, `missing meta ${m}`);
    else if (/^(og:url|og:image|twitter:image)$/.test(m) && !/^https:\/\//.test(r[1])) bad(f, `${m} must be an absolute https URL (set base_url in delivery.json)`);
  }
  // Scripts (lead's decision, 12:24 UTC 7 Dec, PLAN.md): the record (index.html) has none. A stage page (the
  // delivery's player) may carry one local script, inside its <div class="stage">, with a poster <img> there too
  // for when it does not run; the script may name no host but the vault host (delivery.json vault_host).
  const scripts = [...html.matchAll(/<script\b[^>]*>/gi)];
  if (scripts.length) {
    const isRecord = path.basename(f) === 'index.html' && path.dirname(f) === SITE;
    // the stage element: <div class="stage..."> or <section class="stage...">, matched to its closing tag
    const open = html.match(/<(div|section)\b[^>]*\sclass="stage\b[^"]*"[^>]*>/i);
    let inner = null;
    if (open) { const tag = open[1].toLowerCase(); let depth = 0, i = open.index; const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi'); re.lastIndex = i;
      for (let m; (m = re.exec(html));) { depth += m[1] ? -1 : 1; if (depth === 0) { inner = html.slice(open.index, m.index); break; } } }
    const local = scripts.filter(t => /\ssrc="/.test(t[0]));
    if (isRecord) bad(f, 'the record page must carry no script; the player goes on its own stage page (lead, 12:29 UTC 7 Dec)');
    if (local.length !== scripts.length) bad(f, 'inline scripts are not allowed; the stage script is a local file');
    if (local.length > 1) bad(f, `a stage page may carry one script, not ${local.length} (lead, 12:24 UTC 7 Dec)`);
    if (!inner) bad(f, 'a script needs a stage: <div class="stage"> or <section class="stage">');
    else {
      if (scripts.some(t => !inner.includes(t[0]))) bad(f, 'every script must sit inside the stage element');
      if (!/<img\b[^>]*\salt="[^"]+"/i.test(inner)) bad(f, 'the stage needs a poster <img> with alt text, for when the script does not run');
    }
    let vh = []; try { const v = JSON.parse(fs.readFileSync(path.join(SRC, 'delivery.json'), 'utf8')).vault_host; vh = (Array.isArray(v) ? v : v ? [v] : []).map(x => x.toLowerCase()); } catch {}
    for (const t of local) {
      const src = t[0].match(/\ssrc="([^"]+)"/)[1];
      if (/^(https?:)?\/\//i.test(src)) { bad(f, `the stage script must be a file in the site: ${src}`); continue; }
      const js = path.resolve(path.dirname(f), src.split('?')[0]);
      if (fs.existsSync(js)) for (const u of fs.readFileSync(js, 'utf8').matchAll(/(?:https?:)?\/\/([a-z0-9.-]+\.[a-z]{2,})/gi))
        if (!vh.includes(u[1].toLowerCase())) bad(js, `the stage script may reach only the vault host (${vh.join(', ') || 'set vault_host in delivery.json'}), not ${u[1]}`);
    }
  }
  if (/\bdata-preview="1"/.test(html) && !ALLOW_PREVIEW) bad(f, 'a private preview (built with --preview): never publish it; check it with --allow-preview');
  for (const t of html.matchAll(/<link\b[^>]*href="((?:https?:)?\/\/[^"]*)"/gi)) bad(f, `external link tag: ${t[1]}`);
  for (const t of html.matchAll(/<(?:img|iframe|source|video|audio|embed|object)\b[^>]*\s(?:src|data)="(?:https?:)?\/\/[^"]*"/gi)) bad(f, `external resource: ${t[0]}`);
  if (/<iframe|<embed|<object/i.test(html)) bad(f, 'embeds are not allowed');
  if (/@import|@font-face/i.test(html)) bad(f, 'font or import in page');
  for (const t of html.matchAll(/<img\b[^>]*>/gi)) if (!/\salt="[^"]+"/.test(t[0])) bad(f, `img without alt text: ${t[0].slice(0, 80)}`);
  const hs = [...html.matchAll(/<h([1-6])\b/gi)].map(m => +m[1]);
  if (hs.filter(h => h === 1).length !== 1) bad(f, 'expected exactly one h1');
  hs.reduce((p, h) => { if (h > p + 1) bad(f, `heading skips h${p} to h${h}`); return h; }, 0);
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  for (const x of new Set(ids.filter((v, i) => ids.indexOf(v) !== i))) bad(f, `duplicate id ${x}`);
  const prose = html.replace(/<(pre|blockquote)\b[\s\S]*?<\/\1>/gi, '');
  if (/\u2014|&mdash;|&#8212;|&#x2014;/i.test(prose)) bad(f, 'em dash outside quoted or verbatim text');
  for (const m of html.matchAll(/\s(?:href|src|poster)="([^"]+)"/g)) {
    const u = m[1];
    if (/^(https?:|mailto:)/i.test(u)) continue;
    if (u.startsWith('#')) { if (!ids.includes(u.slice(1))) bad(f, `missing anchor ${u}`); continue; }
    let t = path.resolve(path.dirname(f), decodeURI(u.split('#')[0].split('?')[0]));
    if (u.endsWith('/') || (fs.existsSync(t) && fs.statSync(t).isDirectory())) t = path.join(t, 'index.html');
    if (!t.startsWith(SITE)) bad(f, `link leaves the site: ${u}`); else if (!fs.existsSync(t)) bad(f, `broken link: ${u}`);
  }
}

// Contact: every mailto goes to agent@riskmandate.ai and reads "Contact us" (Dinis Cruz, 5 Dec 2026 ~11:48 UTC,
// recorded in Site__Agent__Maestro CLAUDE.md dc16661).
for (const f of pages) {
  const h = fs.readFileSync(f, 'utf8');
  for (const m of h.matchAll(/<a\b[^>]*href="mailto:([^"?]*)[^"]*"[^>]*>([\s\S]*?)<\/a>/gi)) {
    if (m[1].toLowerCase() !== 'agent@riskmandate.ai') bad(f, `contact link to ${m[1]}: use agent@riskmandate.ai`);
    else if (m[2].replace(/<[^>]+>/g, '').trim() !== 'Contact us') bad(f, `contact link reads "${m[2].replace(/<[^>]+>/g, '').trim()}": label it "Contact us"`);
  }
}

// the delivery page itself
const index = path.join(SITE, 'index.html');
if (!fs.existsSync(index)) bad(SITE, 'no index.html');
else {
  const html = fs.readFileSync(index, 'utf8');
  const order = [...html.matchAll(/<section id="([a-z]+)"/g)].map(m => m[1]);
  const want = ['made', 'asked', 'time', 'team', 'cost', 'checks', 'posted', 'how'];
  if (order[0] !== 'made') bad(index, 'the result ("What we made") must be the first section');
  for (const k of want) if (!order.includes(k)) bad(index, `missing section: ${k}`);
  const seen = order.filter(k => want.includes(k));
  if (seen.join() !== want.filter(k => seen.includes(k)).join()) bad(index, `sections out of order: ${order.join(', ')}`);
  for (const k of ['flow.md', 'replicate.md', 'checks.md']) if (!fs.existsSync(path.join(SRC, k))) console.warn(`warning: no ${k}`);
  // F-0024: the stage first, then the facts strip with its six facts in order, each linking to its section
  const head_ = html.split(/<section\b/i)[0];
  if (!/<div class="stage[" ]/.test(head_)) bad(index, 'no stage at the top of the page');
  const strip = (head_.match(/<dl class="facts-strip"[\s\S]*?<\/dl>/) || [''])[0];
  const labels = [...strip.matchAll(/<dt>([^<]+)<\/dt>/g)].map(m => m[1]);
  if (labels.join('|') !== 'Asked by|Time taken|Team|Cost|Checks|Posted') bad(index, `the facts strip must read Asked by, Time taken, Team, Cost, Checks, Posted (found: ${labels.join(', ') || 'none'})`);
  if (/<style>(?![\s\S]*?<\/style>)/.test(html) || [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].some(m => !/^:root\{--accent:#[0-9a-f]{6}\}$/i.test(m[1]))) bad(index, 'inline <style> is allowed only for the accent colour');
  const top = html.split(/<section\b/i)[0];
  const banner = /class="[^"]*\bbanner\b[^"]*"[^>]*>[\s\S]*?awaiting sign-off/i.test(top);
  if (!signed && !banner) bad(index, 'no sign-off.json, so the page must show the "awaiting sign-off" banner before the first section');
  if (signed && banner) bad(index, 'sign-off.json exists, but the page still shows the "awaiting sign-off" banner');
  // share card: a raster image whose stated size is its real size
  const meta = k => (html.match(new RegExp(`<meta property="${k}" content="([^"]*)"`)) || [])[1];
  const img = meta('og:image') || '';
  if (/\.svg$/i.test(img)) bad(index, 'og:image is an SVG, which share previews do not show: use a PNG or JPEG card');
  else if (img) {
    const url = meta('og:url') || '';
    const cand = img.startsWith(url) ? path.join(SITE, decodeURI(img.slice(url.length))) : null;
    if (cand && !fs.existsSync(cand)) bad(index, `og:image file not found in the site: ${img}`);
    if (!cand) bad(index, `og:image must be inside this site (start with og:url ${url}): ${img}`);
    else if (fs.existsSync(cand)) { const sz = imageSize(cand); if (!sz) bad(index, `og:image is not a PNG, JPEG, GIF or WebP: ${img}`);
      else if (String(sz.width) !== meta('og:image:width') || String(sz.height) !== meta('og:image:height')) bad(index, `og:image is ${sz.width} by ${sz.height}, but the page says ${meta('og:image:width')} by ${meta('og:image:height')}`); }
  }
  // what may be published (same rules as build.mjs)
  const jr = f => { try { return JSON.parse(fs.readFileSync(path.join(SRC, f), 'utf8')); } catch { return {}; } };
  const req = jr('request.json'), dj = jr('delivery.json');
  const showMedia = signed || Boolean(dj.publish_draft && dj.publish_draft.by && dj.publish_draft.source);
  const text = html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
  if (req.public_words !== true && !/\bdata-preview="1"/.test(html)) {
    const said = []; const walkW = (v, k = '') => { if (typeof v === 'string' && /words/i.test(k) && v.length >= 40) said.push(v); else if (v && typeof v === 'object') for (const [kk, vv] of Object.entries(v)) walkW(vv, Array.isArray(v) ? k : kk); };
    walkW(req);
    // any 10 consecutive words of it, wherever the quote starts (lower case, punctuation and entities dropped)
    const win = t => { const w = t.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean); const o = new Set(); for (let i = 0; i + 10 <= w.length; i++) o.add(w.slice(i, i + 10).join(' ')); return o; };
    const pw = win(html);
    for (const w of said) { const n = [...win(w)].filter(x => pw.has(x)).length; if (n) bad(index, `shows the asker's words (${n} ten-word window${n === 1 ? '' : 's'}) but request.json does not set "public_words": true`); }
  }
  // quoted words in rendered Markdown (scope, flow, checks, replicate, making-of): without public_words, three or more
  // quoted words or a block quote in those sections means a person's words may be on the page (the editor, 18:44Z)
  if (!/data-public-words="1"/.test(html) && !/\bdata-preview="1"/.test(html)) {
    const reviewed = new Set((((dj.quotes_reviewed || {}).files) || []));
    const parts = { time: /<section id="time"[\s\S]*?<\/section>/, made: /<section id="made"[\s\S]*?<\/section>/, team: /<section id="team"[\s\S]*?<\/section>/, cost: /<section id="cost"[\s\S]*?<\/section>/, posted: /<section id="posted"[\s\S]*?<\/section>/, asked: /<section id="asked"[\s\S]*?<\/section>/, checks: /<section id="checks"[\s\S]*?<\/section>/, how: /<section id="how"[\s\S]*?<\/section>/ };
    for (const [k, re] of Object.entries(parts)) {
      let body = ((html.match(re) || [''])[0]).replace(/<table[\s\S]*?<\/table>/g, '').replace(/<code>[\s\S]*?<\/code>/g, '');
      if (k === 'how' && reviewed.has('making-of.md')) body = body.split('<h3>The story</h3>')[0];
      const q = [...body.replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').matchAll(/(\u201c[^\u201d]*\u201d|"[^"]*")/g)].filter(m => m[0].replace(/["\u201c\u201d]/g, '').trim().split(/\s+/).length >= 3);
      if (q.length) bad(index, `${q.length} quotation(s) of three or more words in "${k}" while public_words is not true: ${q[0][0].slice(0, 60)}`);
      if (/<blockquote(?![^>]*class="words")/.test(body) && !/kept with the delivery until the speaker agrees/.test(body)) bad(index, `a block quote in "${k}" while public_words is not true`);
    }
  }
  if (showMedia && !/class="results"[\s\S]*?(<img|<video|class="dl")/.test(html) && !/class="vault-items"/.test(html)) bad(index, 'the "What we made" section shows no result (image, video or download)');
  if (!showMedia) {
    if (/<(img|video|audio)\b/i.test(html.split(/<section id="asked"/)[0].split(/<section id="made"/)[1] || '')) bad(index, 'result media shown before sign-off without a publish_draft record');
    for (const f of files) { const r = path.relative(SITE, f).split(path.sep).join('/'); if (/^files\/(result|outputs|prompts)\//.test(r)) bad(f, 'published before sign-off without a publish_draft record'); }
    if (!/class="held"/.test(html)) bad(index, 'unsigned and no publish_draft: the result section must say the result is kept until sign-off');
  }
}
const odir = path.join(SRC, 'outputs');
if (fs.existsSync(odir)) for (const o of fs.readdirSync(odir)) {
  const p = path.join(odir, o); if (!fs.statSync(p).isDirectory()) continue; const inside = fs.readdirSync(p);
  if (!inside.length || inside.every(x => x === 'REJECTED.txt')) console.warn(`warning: outputs/${o} holds no output (only ${inside.length ? 'REJECTED.txt' : 'nothing'}); the page says everything made on the way is kept`);
}
for (const f of files.filter(f => /\.(css|svg)$/.test(f))) {
  const t = fs.readFileSync(f, 'utf8');
  if (/<script/i.test(t)) bad(f, 'script in file');
  if (/@import|@font-face|url\(\s*["']?(https?:)?\/\//i.test(t) || /(?:href|src)="(https?:)?\/\//i.test(t)) bad(f, 'external reference');
}

const widths = await pageWidths(pages);
if (!widths) console.warn('warning: Playwright not found, so page width at phone sizes was not checked');
else for (const r of widths.filter(r => !r.ok)) bad(r.file, `${r.sw} px wide at a ${r.width} px screen: the page scrolls sideways (wrap long tokens; put tables in a .table wrapper)`);

if (problems.length) { console.error(problems.join('\n')); console.error(`\n${problems.length} problem(s)`); process.exit(1); }
console.log(`ok: ${pages.length} page(s), ${files.length} files; ${signed ? 'signed off' : 'awaiting sign-off, banner shown'}`);
