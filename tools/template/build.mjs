// Delivery sites (F-0024, deliverable 2): builds one delivery's website from the delivery's own files.
// Forked from Site__Factory templates/delivery-site (cl-8.services.site, critic-passed at eb7c0c1; Site__Factory 4f271be),
// with the F-0024 sections added: at a glance, the team, brief to sign-off, cost, where it was posted, the making-of,
// and a "play" block for a delivery's main experience (a deck, a film). See README.md.
// Usage:  node build.mjs <delivery-dir> [--out <site-dir>]      (default out: <delivery-dir>/site)
// Reads, from <delivery-dir>:
//   delivery.json   title, summary, base_url, repository, result items (see README.md)
//   request.json    the request: asker, asked, words (verbatim), source, input
//   status.json     state and history
//   models.json     external models (parameters, runs, tokens, cost) and the agents' sessions
//   flow.md, replicate.md, checks.md, scope.md   (Markdown; any may be missing)
//   prompts/        verbatim prompts (text files, shown in full)
//   outputs/        everything made on the way (listed by name)
//   team.json       {lead, cells, agents:[{agent, role, session, cell}]}                        (F-0024)
//   timeline.json   {brief:{at, what, source}, steps:[{at, what, source, kind}]}                  (F-0024)
//   posted.json     [{where, url, at, by, source}]  (Instagram, YouTube, ...; empty: not posted)   (F-0024)
//   making-of.md    the story of how it was made (or delivery.json making_of: a path to one)    (F-0024)
//   sign-off.json   {signed_by, signed_at, commit, words, source}; until it exists the page carries
//                   an "awaiting sign-off" banner
// Design pass 1 (cl-1.design, Site__Agent__Design pass-1.md, the shared pattern for every delivery site): a sticky top
// bar (id, short title, status pill), one section nav that scrolls inside itself, a hero with one sentence and one
// primary action, the facts tiles, the sign-off banner under the hero, charts drawn from data (delivery.json
// "figures", inlined as SVG), technical detail folded away, light and dark from the reader's setting, and a footer
// with the build. Optional delivery.json fields it reads: short_title, lede, stage.secondary [{href, label, note}],
// stage.note_href, stage.note_label, stage.technical (Markdown, shown under "Technical details"), card_fact,
// figures [{id, section, place: start|end, file, narrow, title}] (file and narrow: SVG files in the delivery folder;
// a <file>.json beside it may give alt, caption, table {caption, head, rows} and lists [{title, items:[{text, href}]}]),
// version. BUILD_COMMIT in the environment names the commit the page was built from.
// No packages needed (Node 18 or later). The default share card is drawn as SVG and rendered to a 1200 by 630 PNG
// with Playwright when it is installed (share previews do not show SVG); without Playwright, give delivery.json a
// raster `card`. vault/ is never read: nothing in it is published.
// Static output: HTML, CSS, SVG and the delivery's own files.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { imageSize } from './imgsize.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const SRC = path.resolve(args[0] || '.');
const OUT = path.resolve(args.includes('--out') ? args[args.indexOf('--out') + 1] : path.join(SRC, 'site'));

const read = f => { const p = path.join(SRC, f); return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null; };
const json = f => { const t = read(f); return t ? JSON.parse(t) : null; };
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---- a small Markdown renderer: headings, paragraphs, lists, fenced code, tables, quotes, inline code, bold, links
function inline(t) {
  const codes = [];
  t = t.replace(/`([^`]+)`/g, (_, c) => `\u0000${codes.push(c) - 1}\u0000`);
  t = esc(t)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, txt, href) => `<a href="${href}">${txt}</a>`)
    .replace(/(^|[\s(])(https?:\/\/[^\s)<]+[^\s)<.,;:])/g, '$1<a href="$2">$2</a>');
  return t.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${esc(codes[+i])}</code>`);
}
let preN = 0; // numbers the code blocks, so each scrolling region has its own label (axe landmark-unique)
function markdown(md, shift = 1) {
  if (!md) return '';
  const lines = md.replace(/\r/g, '').split('\n'); const out = []; let i = 0;
  const isTable = l => /^\s*\|.*\|\s*$/.test(l);
  while (i < lines.length) {
    const l = lines[i];
    if (/^\s*$/.test(l)) { i++; continue; }
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(l)) { out.push('<hr>'); i++; continue; }
    if (/^```/.test(l)) { const buf = []; i++; while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]); i++; out.push(`<pre tabindex="0" role="region" aria-label="Code block ${++preN}; scroll sideways on a small screen"><code>${esc(buf.join('\n'))}</code></pre>`); continue; }
    const h = l.match(/^(#{1,6})\s+(.*)$/);
    if (h) { const n = Math.min(6, h[1].length + shift); out.push(`<h${n}>${inline(h[2])}</h${n}>`); i++; continue; }
    if (isTable(l) && i + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
      const row = r => r.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      const head = row(l); i += 2; const body = [];
      while (i < lines.length && isTable(lines[i])) body.push(row(lines[i++]));
      out.push(`<div class="table" tabindex="0" role="region" aria-label="A table; scroll sideways on a small screen"><table><thead><tr>${head.map(c => `<th scope="col">${inline(c)}</th>`).join('')}</tr></thead><tbody>${body.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      continue;
    }
    if (/^>\s?/.test(l)) { const buf = []; while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, '')); out.push(`<blockquote>${markdown(buf.join('\n'), shift)}</blockquote>`); continue; }
    const li = /^(\s*)([-*]|\d+\.)\s+(.*)$/;
    if (li.test(l)) {
      const ordered = /\d+\./.test(l.match(li)[2]); const items = [];
      while (i < lines.length && (li.test(lines[i]) || (/^\s{2,}\S/.test(lines[i]) && items.length))) {
        const m = lines[i].match(li);
        if (m && m[1].length < 2) items.push(m[3]); else items[items.length - 1] += ' ' + lines[i].trim().replace(/^([-*]|\d+\.)\s+/, '');
        i++;
      }
      out.push(`<${ordered ? 'ol' : 'ul'}>${items.map(t => `<li>${inline(t)}</li>`).join('')}</${ordered ? 'ol' : 'ul'}>`);
      continue;
    }
    const buf = [];
    while (i < lines.length && !/^\s*$/.test(lines[i]) && !/^(#{1,6}\s|```|>|\s*([-*]|\d+\.)\s)/.test(lines[i]) && !isTable(lines[i])) buf.push(lines[i++]);
    out.push(`<p>${inline(buf.join(' '))}</p>`);
  }
  return out.join('\n');
}

// ---- inputs
const d = json('delivery.json') || {};
const req = json('request.json') || {};
const st = json('status.json') || {};
const models = json('models.json');
const signoff = json('sign-off.json');
const team = json('team.json');
// timeline: timeline.json, or delivery.json "timeline": a path to a beats file ({beats:[{t, kind, caption, source}]})
const KIND = { ask: 'person', decision: 'person', signoff: 'done', done: 'done', check: 'done', rc: 'done', freeze: 'done', delivery: 'done', stall: 'risk', spend: 'risk', fix: 'fail' };
const timeline = (() => {
  if (d.timeline && fs.existsSync(path.resolve(SRC, d.timeline))) {
    const j = JSON.parse(fs.readFileSync(path.resolve(SRC, d.timeline), 'utf8'));
    const beats = (j.beats || j.steps || []).map(b => ({ at: b.at || b.t, what: b.what || b.caption, source: b.source, kind: KIND[b.kind] || (['person', 'done', 'risk', 'fail', 'agent'].includes(b.kind) ? b.kind : 'agent') }));
    const brief = beats.find(b => b.kind === 'person') || beats[0];
    return { brief: { ...brief, at_text: (j.brief_at_text || null) }, steps: beats.filter(b => b !== brief) };
  }
  return json('timeline.json');
})();
const posted = json('posted.json');
const makingOf = d.making_of ? (fs.existsSync(path.resolve(SRC, d.making_of)) ? fs.readFileSync(path.resolve(SRC, d.making_of), 'utf8') : null) : read('making-of.md');
const accent = /^#[0-9a-f]{6}$/i.test((d.theme || {}).accent || '') ? d.theme.accent : null;
// What may be published. The asker's words: only when request.json says "public_words": true.
// The result's media and the prompts in full: only once signed off, or when delivery.json carries
// "publish_draft": {by, at, source} recording who allowed the draft to be shown. Otherwise the page says
// they are kept with the delivery. (A delivery page once showed private remarks from a brief: never again.)
const publicWords = req.public_words === true;
// --preview: a private preview that also shows the asker's words, marked so. It is stamped noindex and
// data-preview, and check.mjs refuses it unless run with --allow-preview: never build it to a public branch.
const PREVIEW = args.includes('--preview');
const BUILD_COMMIT = /^[0-9a-f]{7,40}$/.test(process.env.BUILD_COMMIT || '') ? process.env.BUILD_COMMIT : '';
const draft = d.publish_draft && d.publish_draft.by && d.publish_draft.source ? d.publish_draft : null;
const showMedia = Boolean(signoff || draft);
const id = d.id || req.id || 'F-NNNN';
const title = d.title || req.title || id;
const summary = d.summary || req.title || '';
const base = (d.base_url || '').replace(/\/?$/, '/');
if (!d.base_url) console.warn('warning: delivery.json has no base_url; Open Graph URLs will be relative');

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'files'), { recursive: true });
const copy = (rel, to = path.join('files', rel)) => {
  const from = path.join(SRC, rel); if (!fs.existsSync(from)) throw new Error(`missing file: ${rel}`);
  fs.mkdirSync(path.dirname(path.join(OUT, to)), { recursive: true }); fs.copyFileSync(from, path.join(OUT, to)); return to;
};
fs.copyFileSync(path.join(HERE, 'assets', 'delivery.css'), path.join(OUT, 'delivery.css'));

// ---- share card (SVG, made here, no external fonts)
// wrap the title to the card: at 72 px bold about 24 characters fit in the 1040 px from x=80; a longer title
// steps down to 58 px (about 30 characters a line), at most 4 lines
const wrap = (t, n) => { const ls = ['']; for (const x of String(t).split(/\s+/)) { if ((ls[ls.length - 1] + ' ' + x).trim().length > n) ls.push(x); else ls[ls.length - 1] = (ls[ls.length - 1] + ' ' + x).trim(); } return ls; };
let cardLines = wrap(title, 24), cardFs = 72;
if (cardLines.length > 3) { cardLines = wrap(title, 30); cardFs = 58; }
if (cardLines.length > 4) { cardLines = cardLines.slice(0, 4); cardLines[3] = cardLines[3].replace(/\s*\S*$/, '') + '…'; }
const cardSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#07060c"/><rect width="1200" height="10" fill="${accent || '#d81ebf'}"/><text x="80" y="120" font-family="Helvetica,Arial,sans-serif" font-size="34" fill="#7fb2e0">${esc(id)} · a Factory delivery · beta</text>${cardLines.map((l, k) => `<text x="80" y="${(cardFs === 72 ? 240 : 220) + k * Math.round(cardFs * 1.17)}" font-family="Helvetica,Arial,sans-serif" font-weight="800" font-size="${cardFs}" fill="#f1eff8">${esc(l)}</text>`).join('')}${d.card_fact ? `<text x="80" y="500" font-family="Helvetica,Arial,sans-serif" font-size="30" fill="#d4d1e4">${esc(d.card_fact)}</text>` : ''}<text x="80" y="560" font-family="Helvetica,Arial,sans-serif" font-size="30" fill="${signoff ? '#5ff0c4' : '#ffbf47'}">${signoff ? 'Signed off' : 'Awaiting sign-off'}</text></svg>\n`;
fs.writeFileSync(path.join(OUT, 'card.svg'), cardSvg);
let card = d.card && (showMedia || !/^(result|outputs)\//.test(d.card)) ? copy(d.card) : null;
if (!card) {
  try {
    const req = createRequire(import.meta.url); let pw;
    try { pw = req('playwright'); } catch { pw = req(req.resolve('playwright', { paths: [process.cwd(), '/usr/lib/node_modules', '/usr/local/lib/node_modules'] })); }
    const b = await pw.chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
    await p.setContent(`<!doctype html><html><body style="margin:0">${cardSvg}</body></html>`);
    await p.screenshot({ path: path.join(OUT, 'card.png') }); await b.close(); card = 'card.png';
  } catch (e) { card = 'card.svg'; console.warn('warning: Playwright not found, so the share card is SVG, which share previews do not show: give delivery.json a PNG or JPEG `card`'); }
}
const cardSize = card.endsWith('.svg') ? { width: 1200, height: 630 } : imageSize(path.join(OUT, card)) || {};

const cardAlt = (card !== 'card.png' && card !== 'card.svg' && d.card_alt) || `${title}, a delivery of the Factory. ${signoff ? 'Signed off.' : 'Awaiting sign-off.'}`;

const REVIEWED = new Set(((d.quotes_reviewed || {}).files) || []);
const QUOTED = /(\u201c[^\u201d]*\u201d|"[^"\n]*")/g;
const quoted = t => [...String(t).matchAll(QUOTED)].some(m => m[0].replace(/^["“]|["”]$/g, '').trim().split(/\s+/).length >= 3);
const HELD = '(A passage that quotes someone is kept with the delivery until it may be shown.)';
function guard(md, file) {
  if (!md || publicWords || PREVIEW || REVIEWED.has(file)) return md;
  // whole blocks, not holes: a paragraph, list or quote that quotes three or more words is withheld as one line,
  // and consecutive withheld blocks share that line; headings stay
  const out = [];
  for (const blk of md.replace(/\r/g, '').split(/\n\s*\n/)) {
    const lines = blk.split('\n'); const head = /^#{1,6}\s/.test(lines[0]) ? lines.shift() : null;
    const body = lines.join('\n');
    if (head) out.push(head);
    if (!body.trim()) continue;
    if (/^>/m.test(body) || quoted(body)) { if (out[out.length - 1] !== HELD) out.push(HELD); }
    else out.push(body);
  }
  return out.join('\n\n');
}
// timeline and history text may carry a person's words: withhold the quotation itself, not only its marks
const guardWords = t => (publicWords || PREVIEW || !quoted(t)) ? t : t.replace(QUOTED, q => q.replace(/^["\u201c]|["\u201d]$/g, '').trim().split(/\s+/).length >= 3 ? '(words kept with the delivery)' : q);
const guardText = t => (publicWords || PREVIEW || !quoted(t)) ? t : t.replace(QUOTED, q => q.replace(/^["“]|["”]$/g, '').trim().split(/\s+/).length >= 3 ? q.replace(/["“”]/g, '') : q);
function long(md, force = false) {
  if (!md) return '';
  md = md.replace(/^#\s.*\n/, '');
  if (md.length < 6000 && !force) return markdown(md, 1);
  const parts = md.split(/\n(?=## )/);
  return parts.map(part => {
    const m = part.match(/^## (.*)\n([\s\S]*)$/);
    const head = m ? `<h3>${inline(m[1])}</h3>` : ''; const body = (m ? m[2] : part).trim();
    const paras = body.split(/\n\s*\n/); const first = paras.shift() || ''; const rest = paras.join('\n\n');
    return `${head}\n${markdown(first, 1)}${rest.length > 400 ? `\n<details><summary>Read it in full</summary>${markdown(rest, 1)}</details>` : markdown(rest, 1)}`;
  }).join('\n');
}
// ---- figures: charts drawn from the delivery's data (SVG files in the delivery folder, made at build time), inlined
// so they take the page's colours in light and dark; the files are published too. A missing file leaves a note in
// its place (the anchor stays), so a build without the data still passes its checks.
const FIG = {};
for (const f of (d.figures || [])) {
  const sec = f.section || 'made'; (FIG[sec] ||= { start: [], end: [] })[f.place === 'end' ? 'end' : 'start'].push(f);
}
const inlineSvg = (rel, cls) => fs.readFileSync(path.join(SRC, rel), 'utf8').replace(/<\?xml[^>]*>\s*/, '').replace(/<style>[\s\S]*?<\/style>/g, '')
  .replace(/^<svg\b([^>]*?)\swidth="\d+"\sheight="\d+"/, '<svg$1').replace(/^<svg\b/, `<svg focusable="false"`).trim().replace(/class="viz-svg ([a-z]+)"/, `class="viz-svg $1 ${cls}"`);
function figure(f) {
  const id = esc(f.id || path.basename(f.file, '.svg'));
  if (!f.file || !fs.existsSync(path.join(SRC, f.file))) { console.warn(`warning: figure ${f.file} not found (drawn at build time from the data): a note is shown in its place`); return `<p id="${id}" class="meta viz-missing">${esc(f.title || 'A chart')}: drawn at build time from the data, which this build did not have.</p>`; }
  const metaP = path.join(SRC, f.file.replace(/\.svg$/, '.json')); const m = fs.existsSync(metaP) ? JSON.parse(fs.readFileSync(metaP, 'utf8')) : {};
  const pub = copy(f.file, f.file); if (f.narrow && fs.existsSync(path.join(SRC, f.narrow))) copy(f.narrow, f.narrow);
  const narrow = f.narrow && fs.existsSync(path.join(SRC, f.narrow));
  // narrow_more (design pass 2, item 5): the rest of a long phone chart, folded under more_label (<details>, no script)
  const more = narrow && f.narrow_more && fs.existsSync(path.join(SRC, f.narrow_more)); if (more) copy(f.narrow_more, f.narrow_more);
  const t = m.table;
  const table = t ? `<details><summary>${esc(m.table_summary || 'The numbers behind the chart')}</summary><div class="table" tabindex="0" role="region" aria-label="${esc(t.caption || f.title || 'The numbers')}"><table><thead><tr>${t.head.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>` : '';
  const lists = (m.lists || []).length ? `<details class="viz-lists-all"><summary>${esc(m.lists_title || 'The lists behind the chart')} (${m.lists.length})</summary><div class="viz-lists">${m.lists.map(l => `<details><summary>${esc(l.title)}</summary><ul>${l.items.map(i => `<li>${i.href ? `<a href="${esc(i.href)}">${esc(i.text)}</a>` : esc(i.text)}</li>`).join('')}</ul></details>`).join('')}</div></details>` : ''; // design pass 2: one fold for all the lists, for a shorter phone page
  return `<figure class="viz" id="${id}">${f.title ? `<h3>${esc(f.title)}</h3>` : ''}<div class="viz-wide${narrow ? '' : ' only'}">${inlineSvg(f.file, 'w')}</div>${narrow ? `<div class="viz-narrow">${inlineSvg(f.narrow, 'n')}${more ? `<details class="viz-more"><summary>${esc(f.more_label || 'Show all')}</summary>${inlineSvg(f.narrow_more, 'n')}</details>` : ''}</div>` : ''}
<figcaption>${inline(m.caption || '')} <a href="${esc(pub)}">The chart as an SVG file</a>.</figcaption>${lists}${table}</figure>`;
}
const figs = (sec, where) => ((FIG[sec] || {})[where] || []).map(figure).join('\n');
// ---- sections (the record). Order and words: template copy v3 (cl-4.workshop.copywriter, Workshop 2d5468e).
const S = [];
const section = (sid, h, body) => body && S.push(`<section id="${sid}" aria-labelledby="${sid}-h">\n<h2 id="${sid}-h" data-n="${String(S.length + 1).padStart(2, '0')}">${h}</h2>\n${figs(sid, 'start')}${body}${figs(sid, 'end')}\n</section>`);
const fmt = t => { const m = String(t || '').match(/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/); return m ? `${+m[3]} ${['January','February','March','April','May','June','July','August','September','October','November','December'][+m[2] - 1]} ${m[1]}, ${m[4]}:${m[5]} UTC` : esc(t || ''); };
const fmtShort = t => { const m = String(t || '').match(/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/); return m ? `${+m[3]} ${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+m[2] - 1]} ${m[4]}:${m[5]} UTC` : esc(t || ''); };
const span = (a, b) => { const ms = Date.parse(b) - Date.parse(a); if (!(ms > 0)) return null; const h = Math.floor(ms / 3600000), m = Math.round(ms % 3600000 / 60000); return `${h} h ${m} min`; };
const ext = (models && models.external) || [];

// 1. What we made
const inVault = r => r.vault && !r.file_in_site;
const items = !showMedia ? [] : (d.result || []).filter(r => !inVault(r)).map(r => {
  const f = copy(r.file); const cap = r.caption ? `<figcaption>${inline(r.caption)}</figcaption>` : '';
  const prev = r.preview ? copy(r.preview) : null;
  if (r.kind === 'image') return `<figure class="result"><a href="${f}"><img src="${f}" alt="${esc(r.alt || r.title || '')}"${r.width ? ` width="${r.width}" height="${r.height}"` : ''} loading="lazy"></a>${cap}</figure>`;
  if (r.kind === 'video') return `<figure class="result"><video controls preload="metadata" src="${f}"${prev ? ` poster="${prev}"` : ''}></video>${cap}</figure>`;
  const size = fs.statSync(path.join(SRC, r.file)).size;
  return `<div class="result file"><p><a class="dl" href="${f}">${esc(r.title || path.basename(r.file))}</a> <span class="meta">${esc(path.extname(r.file).slice(1).toUpperCase())}, ${(size / 1024 / 1024).toFixed(1)} MB</span></p>${prev ? `<figure><img src="${prev}" alt="${esc(r.alt || 'A preview of ' + (r.title || r.file))}" loading="lazy"></figure>` : ''}${cap}</div>`;
});
let made = d.result_intro ? `<p>${inline(d.result_intro)}</p>\n` : '';
if ((d.stage || {}).note) { const nh = d.stage.note_href || d.stage.href; made += `<div class="play">${nh ? `<a class="btn" href="${esc(nh)}">${esc(d.stage.note_label || d.stage.label || 'Play it')}</a>` : ''}<p>${inline(d.stage.note)}</p></div>\n`; }
if ((d.stage || {}).technical) made += `<details class="tech"><summary>Technical details</summary>${markdown(d.stage.technical, 2)}</details>\n`;
const list = `<ul class="made">${(d.result || []).map(r => `<li>${esc(r.title || path.basename(r.file))}${r.caption ? `: <span class="meta">${inline(r.caption)}</span>` : ''}</li>`).join('')}</ul>`;
if (!showMedia) made += `<p class="held">${inline(d.held_note || "Kept in the delivery's private vault until it is signed off.")}</p>\n${list}`;
else {
  if (!signoff && draft) made += `<p class="meta">Shown before sign-off because ${esc(draft.by)} allowed it on ${esc(draft.at || '')} (${inline(draft.source)}).</p>\n`;
  const vaulted = (d.result || []).filter(inVault);
  if (vaulted.length) made += `<ul class="vault-items">${vaulted.map(r => `<li><strong>${esc(r.title || path.basename(r.file))}</strong>${r.caption ? `: ${inline(r.caption)}` : ''} <span class="meta">in the vault, <code>${esc(r.vault.path || '')}</code>${r.vault.sha256 ? `, sha256 <code>${esc(String(r.vault.sha256).slice(0, 12))}</code>` : ''}${r.vault.size ? `, ${(r.vault.size / 1024 / 1024).toFixed(1)} MB` : ''}</span></li>`).join('')}</ul>\n`;
  const groups = d.result_groups || null;
  made += groups ? groups.map(g => `<h3>${esc(g.title)}</h3>${g.note ? `<p>${inline(g.note)}</p>` : ''}<div class="results">${g.files.map(f => items[(d.result || []).findIndex(r => r.file === f)]).join('\n')}</div>`).join('\n')
    : items.length ? `<div class="results">${items.join('\n')}</div>` : '';
  if ((d.result || []).length > 6) made += `<details><summary>Every file (${d.result.length})</summary>${list}</details>`;
}
const aiWhat = [...new Set(ext.map(m => m.made).filter(Boolean))];
if (aiWhat.length) made += `\n<p class="ai">Made with AI: ${aiWhat.map(esc).join(', ')}.</p>`;
section('made', 'What we made', made);

// 2. What was asked
const reqRows = [['Asked by', req.asker], ['When', req.asked], ['Service', req.service], ['Input', d.input_summary || req.input], ['Source', req.source]].filter(r => r[1]);
const quote = (label) => `<blockquote class="words"><p>${inline(String(req.words).replace(/^"|"$/g, ''))}</p></blockquote><p class="meta">${label}</p>`;
let ask = '';
if (publicWords && req.words) ask = quote(`In ${esc(req.asker || 'the asker')}'s words, ${esc(req.asked || '')}.`);
else {
  ask = `<p>${inline(d.request_summary || req.public_summary || `A request for ${req.service ? 'a ' + req.service : 'this delivery'}: ${title}.`)}</p>\n<p class="meta">A summary. The full request is kept with the delivery.</p>`;
  if (PREVIEW && req.words) ask += `\n<div class="preview-words"><p class="wait">Private preview: the asker's words, not yet public.</p>${quote('')}</div>`;
}
section('asked', 'What was asked', `${ask}
<dl class="facts">${reqRows.map(([k, v]) => `<dt>${k}</dt><dd>${inline(v)}</dd>`).join('')}</dl>
${read('scope.md') ? `<details><summary>The scope: what was and was not to be made</summary>${markdown(guard(read('scope.md'), 'scope.md'), 2)}</details>` : ''}`);

// 3. Brief to sign-off
const briefAt = timeline && timeline.brief && timeline.brief.at;
const took = briefAt && signoff ? span(briefAt, signoff.signed_at) : null;
const lastAt = timeline && (timeline.steps || []).length ? timeline.steps[timeline.steps.length - 1].at : null;
const sofar = !signoff && briefAt && lastAt ? span(briefAt, lastAt) : null;
const hist = (st.history || []).map(h => `<li><time datetime="${esc(h.at || '')}">${fmtShort(h.at)}</time><strong>${esc(h.state)}</strong>${h.note ? `: ${inline(guardWords(h.note))}` : ''}</li>`).join('');
const steps = timeline && (timeline.steps || []).length ? `<details><summary>Every step from brief to ${signoff ? 'sign-off' : 'today'}</summary><ol class="timeline">${[{ ...timeline.brief, kind: 'person' }, ...timeline.steps].map(x => `<li class="k-${esc(x.kind || 'agent')}"><time datetime="${esc(x.at)}">${fmtShort(x.at)}</time>${inline(guardWords(x.what || ''))}${x.source ? ` <span class="meta">(${inline(guardWords(x.source))})</span>` : ''}</li>`).join('')}</ol></details>` : '';
section('time', 'How long it took', `<p class="time-line">${briefAt ? `Asked ${fmt(briefAt)}. ` : ''}${signoff ? `Signed off ${fmt(signoff.signed_at)}.${took ? ` <strong>${took.replace(' h ', ' hours ').replace(' min', ' minutes')} from brief to sign-off.</strong>` : ''}` : '<span class="wait">Not signed off yet.</span>'}</p>
${hist ? `<ol class="timeline states">${hist}</ol>` : ''}
${steps}
${signoff ? `<p class="ok">Signed off by ${esc(signoff.signed_by)}${signoff.words ? `: “${inline(signoff.words)}”` : '.'}</p>${signoff.source ? `<p class="meta">Source: ${inline(signoff.source)}${signoff.commit ? `, commit <code>${esc(signoff.commit)}</code>` : ''}</p>` : ''}` : ''}`);

// 4. The team: the plain list. (The agents-as-lights figure was dropped in design pass 2, item 7: on a phone its labels
// were about 7 px, and the list below already names every agent.)
let teamHtml = '';
if (team && (team.agents || []).length) {
  const ag = [...team.agents].sort((a, b) => (b.agent === team.lead) - (a.agent === team.lead));
  teamHtml = `<p>The agents that made it.${team.all_signed ? ' Every commit is signed with the agent’s own key.' : ''}</p>
<div class="table" tabindex="0" role="region" aria-label="The agents, their roles and sessions"><table><thead><tr><th scope="col">Agent</th><th scope="col">Role</th><th scope="col">Commits</th><th scope="col">Session</th></tr></thead><tbody>${ag.map(a => `<tr><td><code>${esc(a.agent)}</code>${a.agent === team.lead ? ' <span class="tag">lead</span>' : ''}</td><td>${inline(a.role || '')}</td><td>${a.commits === undefined || a.commits === null ? '<span class="meta">not recorded</span>' : esc(a.commits)}</td><td>${a.session ? `<a href="${esc(a.session)}">session</a>` : '<span class="meta">not recorded</span>'}</td></tr>`).join('')}</tbody></table></div>
<p class="meta">Each session is where that agent did the work; its link is kept as the record, and may need access to open.</p>
<p class="meta">${team.people ? `People: ${esc(team.people)}.` : signoff ? 'One person asked and signed off.' : 'One person asked.'}${team.source ? ` Source: ${inline(team.source)}` : ''}</p>`;
} else teamHtml = '<p>Team not recorded.</p>';
section('team', 'The team', teamHtml);

// 5. What it cost
const money = v => (v === undefined || v === null || v === '') ? '<span class="meta">not recorded</span>'
  : (Number(v) > 0 && Number(v) < 0.005) ? 'under US$ 0.01' : `US$ ${Number(v).toFixed(2)}`;
let cost = '';
if (models) {
  cost = `<p>What each model and agent session cost, as measured.</p>`;
  const rows = [...ext.map(m => [`<code>${esc(m.model)}</code>${m.note ? `<br><span class="meta">${inline(m.note)}</span>` : ''}`, `${esc(m.runs ?? '')}${m.rejected ? ` <span class="meta">(${esc(m.rejected)} rejected)</span>` : ''}`, m.prompt_tokens === undefined && m.completion_tokens === undefined ? '<span class="meta">n/a</span>' : `${esc(m.prompt_tokens ?? '')} / ${esc(m.completion_tokens ?? '')}`, m.cost_text ? inline(m.cost_text) : money(m.cost_usd)]),
    ...(models.agent_sessions || []).map(a => [`${esc(a.agent)} <span class="meta">agent session</span>`, '', '', money(a.cost_usd)])];
  if (rows.length) cost += `<div class="table" tabindex="0" role="region" aria-label="What each model and agent session cost"><table><thead><tr><th scope="col">Model or agent</th><th scope="col">Runs</th><th scope="col">Tokens</th><th scope="col">Cost</th></tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  cost += models.total_text ? `<p><strong>Total: ${inline(models.total_text)}.</strong></p>` : models.total_cost_usd !== undefined ? `<p><strong>Total: US$ ${Number(models.total_cost_usd).toFixed(2)}.</strong></p>` : '';
  if (models.cost_note) cost += `<p class="meta">${inline(models.cost_note)}</p>`;
} else cost = '<p>Cost not recorded.</p>';
section('cost', 'What it cost', cost);

// 6. The checks
const checksMd = read('checks.md');
// "Verify this" (audience panel, pass 1; intro: template copy v4, Workshop 7de9207): every claim a reviewer can check for themselves, with where to check it
const verify = (d.verify || []).length ? `<h3>Verify this</h3>\n<p>Each claim you can check for yourself, and where.</p>\n<div class="table" tabindex="0" role="region" aria-label="Verify this"><table><thead><tr><th scope="col">Claim</th><th scope="col">Result</th><th scope="col">Check it here</th></tr></thead><tbody>${d.verify.map(v => `<tr><td>${inline(guardText(v.what))}</td><td>${inline(guardText(v.result || ''))}</td><td>${inline(v.where || '')}</td></tr>`).join('')}</tbody></table></div>` : '';
const caught = (d.caught || []).length ? `<ul class="caught">${d.caught.map(c => `<li>Caught: ${inline(guardText(c.what))}, fixed in <code>${esc(c.commit)}</code>.</li>`).join('')}</ul>\n` : '';
section('checks', 'The checks', `${caught}<p>A second agent checked it against the definition of done before sign-off.</p>\n${checksMd ? long(guard(checksMd, 'checks.md')) : '<p>No checks recorded yet.</p>'}\n${verify}`);

// 7. Where it was posted
section('posted', 'Where it was posted', `<p>Where this delivery was shared, as reported by the agents that posted it.</p>
${posted && posted.length ? `<ul class="posted">${posted.map(p => `<li><strong>${esc(p.where)}</strong>: <a href="${esc(p.url)}">${esc(p.url)}</a> <span class="meta">(${esc(p.at || '')})${p.by ? `, posted by ${esc(p.by)}` : ''}.</span></li>`).join('')}</ul>`
  : `<p>${signoff ? 'Not posted yet.' : 'Not posted. Nothing is posted before sign-off.'}</p>`}`);

// 8. How it was made: the flow, every prompt, everything made on the way, how to make it again, and the story
let how = `<p>Every prompt, model and run, and what was rejected on the way.</p>`;
if (d.views) how += `<div class="play views">${d.views.href && d.views.live ? `<a class="btn" href="${esc(d.views.href)}">${esc(d.views.label)}</a>` : `<strong>${esc(d.views.label)}</strong>`}<p>${inline(d.views.note || '')}</p></div>`;
// design pass 2, item 6: a "## Steps ..." part of flow.md lists commits, not milestones: it is folded under "Every step"
const foldSteps = md => md.split(/\n(?=## )/).map(part => { const m = part.match(/^## (Steps\b.*)\n([\s\S]*)$/); return m ? `\u0001${m[1]}\u0002${m[2]}` : part; });
if (read('flow.md')) how += `<h3>The flow</h3>\n` + foldSteps(guard(read('flow.md'), 'flow.md').replace(/^#\s.*\n/, '')).map(p => p.startsWith('\u0001')
  ? (([h, b]) => `<details><summary>Every step</summary><p class="meta">${inline(h.replace(/^Steps\s*/, '').replace(/^\((.*)\)$/, '$1'))}</p>${markdown(b, 1)}</details>`)(p.slice(1).split('\u0002'))
  : long(p)).join('\n');
const pdir = path.join(SRC, 'prompts');
if (fs.existsSync(pdir)) {
  const ps = fs.readdirSync(pdir).filter(f => !f.startsWith('.')).sort();
  how += `<h3>Every prompt</h3>\n` + (!showMedia ? `<p>${ps.length} prompt file${ps.length === 1 ? '' : 's'}, kept verbatim with the delivery until it is signed off:</p>\n<ul>${ps.map(f => `<li><code>${esc(f)}</code></li>`).join('')}</ul>`
    : `<p>${ps.length} prompt file${ps.length === 1 ? '' : 's'}, exactly as used.</p>\n` + ps.map(f => { const to = copy(path.join('prompts', f)); const t = fs.readFileSync(path.join(pdir, f), 'utf8'); return `<details><summary>${esc(f)}</summary><pre class="prompt" tabindex="0" role="region" aria-label="${esc(f)}, the prompt in full">${esc(t.length > 60000 ? t.slice(0, 60000) + '\n[cut here: see the file]' : t)}</pre><p><a href="${to}">The file</a></p></details>`; }).join('\n'));
}
const odir = path.join(SRC, 'outputs');
if (fs.existsSync(odir)) {
  const os_ = fs.readdirSync(odir).filter(f => !f.startsWith('.')).sort();
  for (const o of os_) { const p = path.join(odir, o); if (fs.statSync(p).isDirectory()) { const inside = fs.readdirSync(p); if (!inside.length || inside.every(x => x === 'REJECTED.txt')) console.warn(`warning: outputs/${o} holds no output: the page says everything made on the way is kept`); } }
  how += `<h3>Everything made on the way</h3>\n<details><summary>${os_.length} intermediate output${os_.length === 1 ? '' : 's'}, rejected ones included</summary><ul class="cols">${os_.map(f => `<li><code>${esc(f)}</code>${fs.existsSync(path.join(odir, f, 'REJECTED.txt')) ? ' <span class="meta">Rejected</span>' : ''}</li>`).join('')}</ul></details>`;
}
// design pass 2: how to make it again shows its opening; its further parts (rebuilding the site, cloning, what was
// tried) are folded under one summary that names them, as technical detail (pass 1, technical detail folded away)
if (read('replicate.md')) { const rep = guard(read('replicate.md'), 'replicate.md').replace(/^#\s.*\n/, ''); const [intro, ...more] = rep.split(/\n(?=## )/);
  how += `<h3>How to make it again</h3>\n${long(intro, rep.length >= 6000)}${more.length ? `\n<details><summary>${more.map(p => inline(p.match(/^## (.*)/)[1])).join('; ')}</summary>${long(more.join('\n'), rep.length >= 6000)}</details>` : ''}`; }
if (makingOf) how += `<h3>The story</h3>\n<details><summary>How this delivery was made, told by the agent who followed it</summary>${long(guard(makingOf, 'making-of.md'))}</details>`;
section('how', 'How it was made', how);

// ---- the facts strip (creative direction 83ae852; labels and empty states: template copy v3). Each fact links to its section.
const nAgents = team && team.agents ? team.agents.length : null;
const facts = [
  ['asked', 'Asked by', req.asker ? `${esc(req.asker)}${req.asked_short ? `<small>${esc(req.asked_short)}</small>` : briefAt ? `<small>${fmtShort(briefAt)}</small>` : ''}` : 'not recorded'],
  ['time', 'Time taken', took ? `${took}<small>brief to sign-off</small>` : sofar ? `${sofar} so far<small>awaiting sign-off</small>` : 'Not yet<small>awaiting sign-off</small>'],
  ['team', 'Team', nAgents ? `${nAgents} agents${team.cells ? `<small>${team.cells.length} cell${team.cells.length === 1 ? '' : 's'}</small>` : ''}` : 'not recorded'],
  ['cost', 'Cost', models ? (models.strip_cost ? `${esc(models.strip_cost)}${models.strip_cost_note ? `<small>${esc(models.strip_cost_note)}</small>` : ''}` : models.total_cost_usd !== undefined ? `US$ ${Number(models.total_cost_usd).toFixed(2)}` : 'not recorded') : 'not recorded'],
  ['checks', 'Checks', d.checks_short ? `${esc(d.checks_short)}${d.checks_note ? `<small>${esc(d.checks_note)}</small>` : ''}` : 'none yet'],
  ['posted', 'Posted', posted && posted.length ? [...new Set(posted.map(p => p.where))].map(esc).join(', ') : signoff ? 'Not yet' : 'Not yet<small>after sign-off</small>'],
];
const strip = `<dl class="facts-strip" aria-label="The facts">${facts.map(([k, l, v]) => `<div class="f-${k}"><dt>${l}</dt><dd${String(v).split('<small>')[0].length > 28 ? ' class="long"' : ''}><a href="#${k}">${v}</a></dd></div>`).join('')}</dl>`;

// ---- the stage: dark, the thing itself first. The record page carries no script: the stage here is a poster
// (shown once the media may be) and a play link to the delivery's own player page (which may carry one local script).
const stg = d.stage || {};
const posterOk = stg.poster && (showMedia || !/^(result|outputs)\//.test(stg.poster));
const poster = posterOk ? copy(stg.poster) : null;
if (stg.page_dir) {
  const pd = path.resolve(SRC, stg.page_dir);
  if (!fs.existsSync(pd)) console.warn(`warning: stage.page_dir not found: ${stg.page_dir}`);
  else for (const f of fs.readdirSync(pd)) { if (f === 'index.html' || /\.(sh|md|py|mjs|cjs)$/.test(f) || f.startsWith('.')) continue; const from = path.join(pd, f); if (fs.statSync(from).isFile()) fs.copyFileSync(from, path.join(OUT, f)); }
}
// the section nav: one row that scrolls inside itself on a phone, never widening the page (pattern items 1 and 2)
const navHtml = `<nav class="sections" aria-label="Sections of this page" tabindex="0">
${[['made', 'Result'], ['asked', 'Request'], ['time', 'Time'], ['team', 'Team'], ['cost', 'Cost'], ['checks', 'Checks'], ['posted', 'Posted'], ['how', 'How it was made']].map(([k, n]) => `<a href="#${k}">${n}</a>`).join('\n')}
</nav>`;
const statusPill = signoff ? `Signed off ${esc(fmtShort(signoff.signed_at).replace(/ \d\d:\d\d UTC$/, ''))}` : 'Awaiting sign-off';
const topHtml = `<header class="top">
<div class="topbar"><p><span class="tb-id">${esc(id)}</span><span class="tb-title"> · ${esc(d.short_title || title)}</span></p><p class="pill${signoff ? ' ok' : ''}">${statusPill}</p></div>
${navHtml}
</header>`;
const secondary = (stg.secondary || []).filter(x => x && x.href && x.label);
const stageHtml = `<div class="stage${poster ? ' has-poster' : ''}">
<div class="stage-in">
<div class="stage-text">
<p class="kicker">${esc(id)} · ${d.factory_url ? `<a href="${esc(d.factory_url)}">a Factory delivery</a>` : 'a Factory delivery'} · <span class="beta">beta</span></p>
<h1>${esc(title)}</h1>
${(d.lede || summary) ? `<p class="lede">${inline(d.lede || summary)}</p>` : ''}
${stg.href || secondary.length ? `<div class="actions">${stg.href ? `<a class="btn" href="${esc(stg.href)}">${esc(stg.label || 'Play it')}</a>` : ''}${secondary.map(x => `<span class="act2"><a href="${esc(x.href)}">${esc(x.label)}</a>${x.note ? `<small>${inline(x.note)}</small>` : ''}</span>`).join('')}</div>` : ''}
</div>
${poster ? `<figure class="poster"><img src="${poster}" alt="${esc(stg.poster_alt || title)}">${stg.poster_caption ? `<figcaption>${inline(stg.poster_caption)}</figcaption>` : ''}</figure>` : ''}
</div>
</div>`;
const bannerHtml = `${signoff ? '' : `<p class="wait banner" role="note"><strong>Awaiting sign-off.</strong> Shown marked as a draft, and shared only once it is signed off.</p>`}
${PREVIEW ? `<p class="wait banner" role="note"><strong>A private link.</strong> Please do not share it.</p>` : ''}`;

// ---- page
const desc = `${summary.replace(/\.$/, '')}. Made by AI agents from one request, ${signoff ? `signed off by ${signoff.signed_by}.` : 'awaiting sign-off.'}`.trim();
const html = `<!doctype html>
<html lang="en-GB"${PREVIEW ? ' data-preview="1"' : ''}${publicWords ? ' data-public-words="1"' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'none'; base-uri 'none'; form-action 'none'">
${PREVIEW ? '<meta name="robots" content="noindex, nofollow">\n' : ''}<title>${esc(`${id}: ${title}`)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(`${id}: ${title}`)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(base)}">
<meta property="og:image" content="${esc(base + card)}">
<meta property="og:image:width" content="${cardSize.width}">
<meta property="og:image:height" content="${cardSize.height}">
<meta property="og:image:alt" content="${esc(cardAlt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(`${id}: ${title}`)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(base + card)}">
<link rel="stylesheet" href="delivery.css">${accent ? `\n<style>:root{--accent:${accent}}</style>` : ''}
</head>
<body>
<a class="skip" href="#main">Skip to the content</a>
${topHtml}
<main id="main">
${stageHtml}
<div class="strip-wrap">${strip}
${bannerHtml}</div>
<div class="main-in">
${S.join('\n')}
<p class="contact">Want one like this? <a href="mailto:agent@riskmandate.ai">Contact us</a>.</p>
</div>
</main>
<footer>
<p><strong>${esc(id)}</strong>: ${esc(title)}.${d.repository ? ` <a href="${esc(d.repository)}">The repository</a>.` : ''}${d.factory_url ? ` <a href="${esc(d.factory_url)}">The Factory's index</a>.` : ''}</p>
<p>${d.factory_url ? `Made by <a href="${esc(d.factory_url)}">the Factory</a>` : 'Made by the Factory'}, part of Sovereign Web. Every delivery comes with its prompts, everything made on the way, the checks, and a way to make it again.</p>
<p>Built${d.version ? ` from version ${esc(d.version)}` : ''}${BUILD_COMMIT ? `${d.version ? ',' : ' from'} commit ${d.repository ? `<a href="${esc(d.repository.replace(/\/$/, ''))}/commit/${esc(BUILD_COMMIT)}"><code>${esc(BUILD_COMMIT.slice(0, 7))}</code></a>` : `<code>${esc(BUILD_COMMIT.slice(0, 7))}</code>`}` : ''}. Static page: no cookies, no tracking, no third-party scripts or fonts. Text CC BY 4.0. <a href="mailto:agent@riskmandate.ai">Contact us</a>.</p>
</footer>
</body>
</html>
`;
fs.writeFileSync(path.join(OUT, 'index.html'), html);
console.log(`built ${path.relative(process.cwd(), OUT) || '.'}: ${S.length} sections, ${items.length} result items, ${signoff ? 'signed off' : 'awaiting sign-off'}${PREVIEW ? ', PRIVATE PREVIEW (never publish)' : ''}`);
