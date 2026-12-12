// F-0036: the page's three infographics (design pass 1, Part 3: 3.1, 3.2 and 3.3), drawn as SVG from the data at
// build time. Nothing here is committed: tools/build-site.sh runs this on the read-only vault clone and writes into
// the scratch copy of the delivery, and the template inlines each chart into the page and publishes the files.
//   node tools/infographics.mjs <vault-clone> <out-dir> [<repo-dir>]
// Reads: <vault-clone>/analysis/themes.json, analysis/disagreements.json, data/corpus.json (headlines, links);
//        <repo-dir>/page-team.json, status.json and `git log` of this repository (the delivery's commits).
// Writes into <out-dir>: <name>.svg (wide), <name>-narrow.svg (a phone), <name>.json (alt text, caption, the
// numbers as a table), for name = themes, disagreements, team-time; and disagreements-narrow-more.svg (design pass 2:
// the phone shows three disagreements, then the other six under "Show all 9").
// Rules (the dataviz method): one axis at most; colour carries identity only with a text label beside it
// (the three disagreement types use the first three slots of the reference palette, validated all-pairs in light
// and dark); text in text colours; light and dark from prefers-color-scheme in the file, and from the page's
// tokens when inlined. No personal names: positions, themes, headlines and agent ids only.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const [VAULT, OUT, REPO = process.cwd()] = process.argv.slice(2);
if (!VAULT || !OUT) { console.error('usage: node tools/infographics.mjs <vault-clone> <out-dir> [<repo-dir>]'); process.exit(2); }
const J = (...p) => JSON.parse(fs.readFileSync(path.join(...p), 'utf8'));
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clean = s => String(s ?? '').replace(/\s*\u2014\s*/g, ', ').replace(/[\u201c\u201d"]/g, '');
fs.mkdirSync(OUT, { recursive: true });

// approximate text width for the system sans (average glyph about 0.54 em), and word wrap to a width in px
const tw = (t, fs_) => String(t).length * fs_ * 0.54;
const wrap = (t, px, fs_) => { const ls = ['']; for (const w of String(t).split(/\s+/)) { const c = (ls[ls.length - 1] + ' ' + w).trim(); if (tw(c, fs_) > px && ls[ls.length - 1]) ls.push(w); else ls[ls.length - 1] = c; } return ls; };
const lines = (arr, x, y, lh, cls, anchor = 'start') => arr.map((l, i) => `<text x="${x}" y="${(y + i * lh).toFixed(1)}" class="${cls}"${anchor !== 'start' ? ` text-anchor="${anchor}"` : ''}>${esc(l)}</text>`).join('');

// the file's own colours (the page uses its tokens instead: tools/template/assets/delivery.css, svg.viz-svg)
const STYLE = `<style>
.bg{fill:#ffffff}.t1{fill:#17151f;font:600 15px system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
.t2{fill:#55526a;font:400 13px system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
.th{fill:#17151f;font:700 17px system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
.tp{fill:#17151f;font:400 14px system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
.tile{fill:#1b64be}.tile-t{fill:#ffffff;font:700 16px system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
.tile-n{fill:#ffffff;font:800 30px system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
.tile-s{fill:#ffffff;font:400 13px system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
.ax{stroke:#c2c2c2;stroke-width:1}.grid{stroke:#e7e7e7;stroke-width:1}
.k-incompatible{--k:#257de0}.k-tension{--k:#f47230}.k-complementary{--k:#00b894}
.kl{stroke:var(--k);stroke-width:2;fill:none}.kd{fill:var(--k);stroke:#ffffff;stroke-width:2}
.kt{fill:#17151f;font:700 12px system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;letter-spacing:.04em}
.ag{fill:#a3168f;stroke:#ffffff;stroke-width:2}.ev{fill:#2f5f8c;stroke:#ffffff;stroke-width:2}.ev.bot{fill:#ffffff;stroke:#55526a}
.wait{fill:none;stroke:#8a5a00;stroke-width:2;stroke-dasharray:4 4}.wait-t{fill:#8a5a00;font:700 13px system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
@media (prefers-color-scheme:dark){.bg{fill:#110f1c}.t1,.th,.tp,.kt{fill:#f1eff8}.t2{fill:#b4b1c8}.tile{fill:#1757ac}
.ax{stroke:#474747}.grid{stroke:#2a2740}.kd{stroke:#110f1c}.k-incompatible{--k:#338ced}.k-tension{--k:#e76624}.k-complementary{--k:#00a888}
.ag{fill:#e44bd0;stroke:#110f1c}.ev{fill:#7fb2e0;stroke:#110f1c}.ev.bot{fill:#110f1c;stroke:#b4b1c8}.wait{stroke:#ffbf47}.wait-t{fill:#ffbf47}}
</style>`;
const svg = (name, variant, w, h, title, desc, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-labelledby="${name}-${variant}-t ${name}-${variant}-d" class="viz-svg ${variant}">` +
  `<title id="${name}-${variant}-t">${esc(title)}</title><desc id="${name}-${variant}-d">${esc(desc)}</desc>${STYLE}<rect class="bg" width="${w}" height="${h}" rx="14"/>${body}</svg>\n`;
const write = (name, wide, narrow, meta) => {
  fs.writeFileSync(path.join(OUT, `${name}.svg`), wide);
  fs.writeFileSync(path.join(OUT, `${name}-narrow.svg`), narrow);
  fs.writeFileSync(path.join(OUT, `${name}.json`), JSON.stringify(meta, null, 1));
};

// ---- 3.1 the map: the pieces in their themes, as tiles whose area is the number of pieces (squarified)
{
  const T = J(VAULT, 'analysis', 'themes.json');
  const corpus = J(VAULT, 'data', 'corpus.json');
  const bySlug = Object.fromEntries(corpus.records.map(r => [r.slug, r]));
  // largest first, but "The rest" last whatever its size, so the named themes come first (design pass 2, item 4)
  const isRest = t => t.id === 'the-rest' || /^the rest$/i.test(t.label);
  const themes = [...T.themes].sort((a, b) => isRest(a) - isRest(b) || b.count - a.count);
  const total = themes.reduce((s, t) => s + t.count, 0);
  const pieces = T.pieces;
  // squarify (Bruls, Huizing, van Wijk) into the rectangle x, y, w, h
  function squarify(items, x, y, w, h) {
    const out = []; let rest = [...items]; const area = w * h; const sum = rest.reduce((s, i) => s + i.v, 0);
    let scaled = rest.map(i => ({ ...i, a: i.v / sum * area }));
    const worst = (row, side) => { const s = row.reduce((t, r) => t + r.a, 0); const mx = Math.max(...row.map(r => r.a)), mn = Math.min(...row.map(r => r.a)); return Math.max(side * side * mx / (s * s), s * s / (side * side * mn)); };
    while (scaled.length) {
      const side = Math.min(w, h); let row = [scaled[0]]; let k = 1;
      while (k < scaled.length && worst([...row, scaled[k]], side) <= worst(row, side)) row.push(scaled[k++]);
      const s = row.reduce((t, r) => t + r.a, 0);
      if (w >= h) { const cw = s / h; let yy = y; for (const r of row) { const rh = r.a / cw; out.push({ ...r, x, y: yy, w: cw, h: rh }); yy += rh; } x += cw; w -= cw; }
      else { const rh = s / w; let xx = x; for (const r of row) { const cw = r.a / rh; out.push({ ...r, x: xx, y, w: cw, h: rh }); xx += cw; } y += rh; h -= rh; }
      scaled = scaled.slice(k);
    }
    return out;
  }
  const W = 1200, H = 700, top = 78, pad = 24, gap = 2;
  const head = `<text x="${pad}" y="40" class="th">${esc(`${pieces} predictions in ${themes.length} themes`)}</text><text x="${pad}" y="62" class="t2">${esc(`Each tile's area is the number of pieces in the theme. A piece can sit in two themes, so the tiles hold ${total} places for ${pieces} pieces.`)}</text>`;
  const tiles = squarify(themes.map(t => ({ v: t.count, t })), pad, top, W - 2 * pad, H - top - pad).map(r => {
    const x = r.x + gap / 2, y = r.y + gap / 2, w = r.w - gap, h = r.h - gap; const lab = wrap(r.t.label, w - 28, 16);
    const share = `${Math.round(r.t.count / pieces * 100)}% of the pieces`;
    return `<g><rect class="tile" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="4"/>` +
      `<text x="${(x + 14).toFixed(1)}" y="${(y + 42).toFixed(1)}" class="tile-n">${r.t.count}</text>` +
      lines(lab, x + 14, y + 66, 20, 'tile-t') + (h > 66 + lab.length * 20 + 14 ? `<text x="${(x + 14).toFixed(1)}" y="${(y + 66 + lab.length * 20 + 2).toFixed(1)}" class="tile-s">${esc(share)}</text>` : '') + `</g>`;
  }).join('');
  const title = `The map: ${pieces} predictions for journalism in 2027 in ${themes.length} themes`;
  const desc = themes.map(t => `${t.label}: ${t.count}`).join('; ') + `. A piece can sit in two themes (${total} places for ${pieces} pieces).`;
  const wide = svg('themes', 'wide', W, H, title, desc, head + tiles);
  // phone (design pass 2, item 3): horizontal bars, the theme's name above a bar whose length is the count and the
  // number at its end; seven rows in about 450 px instead of a column of proportional tiles
  const NW = 360, bx = 16, maxBar = NW - 2 * bx - 44, maxC = Math.max(...themes.map(t => t.count));
  const nb = []; const nhead = `<text x="16" y="32" class="th">${esc(`${pieces} predictions, ${themes.length} themes`)}</text>` + lines(wrap(`Bar length is the number of pieces. A piece can sit in two themes (${total} places).`, NW - 32, 13), 16, 54, 17, 't2');
  let y = 54 + wrap(`Bar length is the number of pieces. A piece can sit in two themes (${total} places).`, NW - 32, 13).length * 17 + 14;
  for (const t of themes) {
    const lab = wrap(t.label, NW - 32, 15); const bw = Math.max(4, t.count / maxC * maxBar);
    nb.push(`<g>${lines(lab, bx, y + 14, 18, 't1')}<rect class="tile" x="${bx}" y="${(y + lab.length * 18 + 2).toFixed(1)}" width="${bw.toFixed(1)}" height="18" rx="3"/><text x="${(bx + bw + 8).toFixed(1)}" y="${(y + lab.length * 18 + 16).toFixed(1)}" class="t1">${t.count}</text></g>`);
    y += lab.length * 18 + 34;
  }
  const narrow = svg('themes', 'narrow', NW, Math.ceil(y + 4), title, desc, nhead + nb.join(''));
  write('themes', wide, narrow, {
    alt: title,
    caption: `Drawn at build time from the vault's analysis/themes.json; the table below holds the same numbers, with what each theme covers.`,
    lists_title: 'The pieces in each theme',
    table: { caption: 'Pieces per theme', head: ['Theme', 'Pieces', 'What it covers'], rows: themes.map(t => [t.label, String(t.count), clean(t.summary)]) },
    lists: themes.map(t => ({ title: `${t.label} (${t.count})`, items: t.slugs.map(s => bySlug[s]).filter(Boolean).map(r => ({ text: clean(r.headline), href: r.url })) })),
  });
}

// ---- 3.2 the nine disagreements: each a line between two positions, a dot at each end sized by its pieces
{
  const D = J(VAULT, 'analysis', 'disagreements.json');
  const ds = D.disagreements; const types = D.types;
  const order = ['incompatible', 'tension', 'complementary'];
  const count = Object.fromEntries(order.map(k => [k, ds.filter(d => d.type === k).length]));
  const r = n => 6 + 3 * Math.sqrt(n);
  const W = 1200, colA = 430, x1 = 470, x2 = 730, colB = 770; let y = 150; const rows = [];
  const legend = order.map((k, i) => `<g class="k-${k}"><line class="kl" x1="24" y1="${62 + i * 20}" x2="54" y2="${62 + i * 20}"/><circle class="kd" cx="54" cy="${62 + i * 20}" r="6"/><text x="68" y="${66 + i * 20}" class="t2">${esc(`${k} (${count[k]}): ${types[k]}`)}</text></g>`).join('');
  const head = `<text x="24" y="36" class="th">${esc(`${ds.length} disagreements between the pieces`)}</text>${legend}`;
  for (const d of ds) {
    const a = wrap(clean(d.a.position), colA - 24, 14), b = wrap(clean(d.b.position), W - colB - 24, 14);
    const n = Math.max(a.length, b.length); const mid = y + 30 + (n - 1) * 9;
    const na = d.a.slugs.length, nb_ = d.b.slugs.length;
    rows.push(`<g class="k-${d.type}"><line class="grid" x1="24" y1="${y - 14}" x2="${W - 24}" y2="${y - 14}"/>` +
      `<text x="24" y="${y + 6}" class="t1">${esc(clean(d.title))}</text><text x="${W - 24}" y="${y + 6}" class="kt" text-anchor="end">${esc(d.type.toUpperCase())}</text>` +
      lines(a, colA, y + 30, 18, 'tp', 'end') + lines(b, colB, y + 30, 18, 'tp') +
      `<line class="kl" x1="${x1}" y1="${mid - 5}" x2="${x2}" y2="${mid - 5}"/><circle class="kd" cx="${x1}" cy="${mid - 5}" r="${r(na).toFixed(1)}"/><circle class="kd" cx="${x2}" cy="${mid - 5}" r="${r(nb_).toFixed(1)}"/>` +
      `<text x="${x1}" y="${mid + 24}" class="t2" text-anchor="middle">${na} piece${na === 1 ? '' : 's'}</text><text x="${x2}" y="${mid + 24}" class="t2" text-anchor="middle">${nb_} piece${nb_ === 1 ? '' : 's'}</text></g>`);
    y += 30 + Math.max(n * 18, 36) + 22;
  }
  const title = `${ds.length} disagreements between the pieces: ${order.map(k => `${count[k]} ${k}`).join(', ')}`;
  const desc = ds.map(d => `${clean(d.title)} (${d.type}): ${clean(d.a.position)} ${d.a.slugs.length} pieces, against: ${clean(d.b.position)} ${d.b.slugs.length} pieces.`).join(' ');
  const wide = svg('disagreements', 'wide', W, Math.ceil(y), title, desc, head + rows.join(''));
  // phone: stacked, one position above the line and one below. Design pass 2, item 5: the first three, with the legend
  // and the counts at the top; the other six are a second file the page shows under "Show all 9" (<details>)
  const NW = 360, FIRST = 3;
  const rowsN = (list, ny) => { const nr = []; for (const d of list) {
    const t = wrap(clean(d.title), NW - 32, 15), a = wrap(clean(d.a.position), NW - 56, 14), b = wrap(clean(d.b.position), NW - 56, 14);
    const na = d.a.slugs.length, nb_ = d.b.slugs.length; let g = `<g class="k-${d.type}"><line class="grid" x1="16" y1="${ny - 22}" x2="${NW - 16}" y2="${ny - 22}"/>`;
    g += lines(t, 16, ny, 19, 't1'); ny += t.length * 19 + 2; g += `<text x="16" y="${ny}" class="kt">${esc(d.type.toUpperCase())}</text>`; ny += 22;
    const ya = ny; g += lines(a, 48, ny + 4, 18, 'tp') + `<text x="48" y="${ny + 4 + a.length * 18}" class="t2">${na} piece${na === 1 ? '' : 's'}</text>`; ny += a.length * 18 + 26;
    const yb = ny; g += lines(b, 48, ny + 4, 18, 'tp') + `<text x="48" y="${ny + 4 + b.length * 18}" class="t2">${nb_} piece${nb_ === 1 ? '' : 's'}</text>`; ny += b.length * 18 + 18;
    g += `<line class="kl" x1="26" y1="${ya}" x2="26" y2="${yb}"/><circle class="kd" cx="26" cy="${ya}" r="${r(na).toFixed(1)}"/><circle class="kd" cx="26" cy="${yb}" r="${r(nb_).toFixed(1)}"/></g>`;
    nr.push(g); ny += 24;
  } return { body: nr.join(''), y: ny }; };
  const nhead = `<text x="16" y="40" class="th">${esc(`${ds.length} disagreements`)}</text>` + order.map((k, i) => `<g class="k-${k}"><circle class="kd" cx="24" cy="${64 + i * 20}" r="6"/><text x="38" y="${68 + i * 20}" class="t2">${esc(`${k} (${count[k]})`)}</text></g>`).join('');
  const first = rowsN(ds.slice(0, FIRST), 140), more = rowsN(ds.slice(FIRST), 40);
  const narrow = svg('disagreements', 'narrow', NW, Math.ceil(first.y - 10), `${title}; the first ${FIRST}`, ds.slice(0, FIRST).map(d => `${clean(d.title)} (${d.type}): ${clean(d.a.position)} ${d.a.slugs.length} pieces, against: ${clean(d.b.position)} ${d.b.slugs.length} pieces.`).join(' '), nhead + first.body);
  const narrowMore = svg('disagreements', 'narrow-more', NW, Math.ceil(more.y - 10), `The other ${ds.length - FIRST} disagreements, ${FIRST + 1} to ${ds.length}`, ds.slice(FIRST).map(d => `${clean(d.title)} (${d.type}): ${clean(d.a.position)} ${d.a.slugs.length} pieces, against: ${clean(d.b.position)} ${d.b.slugs.length} pieces.`).join(' '), more.body);
  fs.writeFileSync(path.join(OUT, 'disagreements-narrow-more.svg'), narrowMore);
  write('disagreements', wide, narrow, {
    alt: title,
    caption: `Drawn from the vault's analysis/disagreements.json at build time. Each line joins two positions; a dot's size is the number of pieces on that side. The type is the analyst's call: ${order.map(k => `${k}, ${types[k]}`).join('; ')}.`,
    table: { caption: 'The disagreements', head: ['Disagreement', 'Type', 'One side (pieces)', 'The other side (pieces)'], rows: ds.map(d => [clean(d.title), d.type, `${clean(d.a.position)} (${d.a.slugs.length})`, `${clean(d.b.position)} (${d.b.slugs.length})`]) },
  });
}

// ---- 3.3 the team and the time: the seven agents of the cell, and the delivery from request to today on one time axis
{
  const team = J(REPO, 'page-team.json'); const st = J(REPO, 'status.json');
  const agents = team.agents || [];
  const req = (st.history || []).find(h => h.state === 'requested');
  let commits = [];
  try {
    commits = execFileSync('git', ['-C', REPO, 'log', '--reverse', '--format=%cI%x09%h%x09%an%x09%s'], { encoding: 'utf8' }).trim().split('\n').filter(Boolean)
      .map(l => { const [at, h, an, s] = l.split('\t'); return { at: Date.parse(at), iso: at, h, bot: /\[bot\]$/.test(an), s: s.replace(/^F-\d+:\s*/, '') }; });
  } catch { console.warn('infographics: no git history, so the time line shows the request only'); }
  // Design pass 2, item 6: the chart shows the milestones a reader cares about, each written whole (no "..."); every
  // commit stays in the table folded under "Every step". A milestone is the first commit whose subject matches, except
  // the design pass, which is the latest one.
  const MILESTONES = [
    [/^the delivery:/i, 'First full draft: the page, the record and the build', 'first'],
    [/review round 1/i, 'Review round 1 on the page', 'first'],
    [/final for sign-off/i, 'Final for sign-off', 'first'],
    [/plain copy/i, 'Plain copy of the vault for reviewers without sgit', 'first'],
    [/design pass (\d+)/i, m => `Design pass ${m[1]}`, 'last'],
  ];
  const all = [...(req ? [{ at: Date.parse(req.at.replace(/Z?$/, 'Z')), iso: req.at, label: 'Request filed', kind: 'req' }] : []),
    ...commits.map(c => ({ at: c.at, iso: c.iso, label: c.s, full: c.s, kind: c.bot ? 'bot' : 'cell', h: c.h }))].sort((a, b) => a.at - b.at);
  const evs = [...(req ? [all.find(e => e.kind === 'req')] : [])];
  for (const [re, lab, which] of MILESTONES) {
    const hits = commits.filter(c => !c.bot && re.test(c.s)); const c = which === 'last' ? hits[hits.length - 1] : hits[0];
    if (c) evs.push({ at: c.at, iso: c.iso, label: typeof lab === 'function' ? lab(c.s.match(re)) : lab, full: c.s, kind: 'cell', h: c.h });
  }
  evs.sort((a, b) => a.at - b.at);
  const t0 = evs.length ? evs[0].at : Date.now(), t1 = all.length ? all[all.length - 1].at : t0 + 1;
  const hhmm = t => new Date(t).toISOString().slice(11, 16);
  const dayHour = t => { const d = new Date(t); return `${d.getUTCDate()} Dec ${hhmm(t)}`; };
  const span = Math.max(1, t1 - t0); const hrs = (span / 3600000);
  const W = 1200, L = 60, R = 860, X = t => L + (t - t0) / span * (R - L);
  // the cell: seven agents as dots in one box
  const cellBox = `<rect x="24" y="64" width="${W - 48}" height="96" rx="12" fill="none" class="ax"/><text x="40" y="88" class="t2">${esc(`One cell, ${agents.length} agents (${(team.cells || [])[0] || ''})`)}</text>` +
    agents.map((a, i) => { const cx = 60 + i * ((W - 120) / Math.max(1, agents.length - 1)); const nm = a.agent.replace(/^predictions\./, '').replace(/@.*$/, ''); return `<circle class="ag" cx="${cx.toFixed(1)}" cy="112" r="9"/><text x="${cx.toFixed(1)}" y="144" class="t2" text-anchor="${i === 0 ? 'start' : i === agents.length - 1 ? 'end' : 'middle'}">${esc(a.agent === team.lead ? `${nm} (lead)` : nm)}</text>`; }).join('');
  // events: labels in lanes under the axis so that none overlap
  // labels in lanes under the axis, placed right to left: a label may not run into a later label in its lane, nor
  // across the leader line of a later event in a deeper lane, so no line crosses any text
  const axisY = 226; const laneH = 22; const placed = [];
  for (const e of [...evs].reverse()) {
    const x = X(e.at); const label = `${hhmm(e.at)} ${e.label}`; const w = tw(label, 13) + 12;
    let lane = 0; while (placed.some(p => p.lane >= lane && x + w > p.x - 4)) lane++;
    placed.push({ e, x, lane, label });
  }
  const lanes = { length: placed.length ? Math.max(...placed.map(p => p.lane)) + 1 : 0 };
  const ev = placed.reverse().map(({ e, x, lane, label }) => { const ly = axisY + 34 + lane * laneH;
    return `<line class="grid" x1="${x.toFixed(1)}" y1="${axisY}" x2="${x.toFixed(1)}" y2="${ly + 4}"/><circle class="ev${e.kind === 'bot' ? ' bot' : ''}" cx="${x.toFixed(1)}" cy="${axisY}" r="6"/><text x="${(x + 5).toFixed(1)}" y="${ly}" class="t2">${esc(label)}</text>`; });
  const H = axisY + 34 + lanes.length * laneH + 30;
  const ticks = []; for (let t = Math.ceil(t0 / 3600000) * 3600000; t <= t1; t += 3600000) ticks.push(`<line class="grid" x1="${X(t).toFixed(1)}" y1="${axisY - 10}" x2="${X(t).toFixed(1)}" y2="${axisY + 10}"/><text x="${X(t).toFixed(1)}" y="${axisY - 16}" class="t2" text-anchor="middle">${esc(dayHour(t))}</text>`);
  const waitX = R + 40;
  const body = `<text x="24" y="40" class="th">${esc(`The team and the time: ${hrs.toFixed(1)} hours from the request to the last commit`)}</text>${cellBox}` +
    `<line class="ax" x1="${L}" y1="${axisY}" x2="${R}" y2="${axisY}"/>${ticks.join('')}<line class="wait" x1="${R}" y1="${axisY}" x2="${waitX + 20}" y2="${axisY}"/><text x="${waitX + 24}" y="${axisY + 5}" class="wait-t">Awaiting sign-off</text>${ev.join('')}`;
  const title = `The team and the time: ${agents.length} agents in one cell; the delivery from request (${dayHour(t0)} UTC) to the last commit (${dayHour(t1)} UTC), now awaiting sign-off`;
  const desc = evs.map(e => `${dayHour(e.at)} UTC: ${e.label}`).join('. ') + '.';
  const wide = svg('team-time', 'wide', W, H, title, desc, body);
  // phone: the agents as a list, the time line downwards
  const NW = 360; let y = 34; const parts = [`<text x="16" y="${y}" class="th">The team and the time</text>`]; y += 28;
  parts.push(`<text x="16" y="${y}" class="t2">${esc(`One cell, ${agents.length} agents`)}</text>`); y += 10;
  agents.forEach((a, i) => { const col = i % 2, row = Math.floor(i / 2); const nm = a.agent.replace(/^predictions\./, '').replace(/@.*$/, ''); parts.push(`<circle class="ag" cx="${28 + col * 170}" cy="${y + 16 + row * 26}" r="7"/><text x="${42 + col * 170}" y="${y + 21 + row * 26}" class="t2">${esc(a.agent === team.lead ? `${nm} (lead)` : nm)}</text>`); });
  y += Math.ceil(agents.length / 2) * 26 + 34;
  const vTop = y, step = 0; const vy = [];
  for (const e of evs) { const lab = wrap(`${dayHour(e.at)} UTC: ${e.label}`, NW - 80, 13); vy.push({ e, y, lab }); y += Math.max(30, lab.length * 17 + 14); }
  parts.push(`<line class="ax" x1="30" y1="${vTop - 8}" x2="30" y2="${y - 20}"/>`);
  for (const v of vy) parts.push(`<circle class="ev${v.e.kind === 'bot' ? ' bot' : ''}" cx="30" cy="${v.y}" r="6"/>` + lines(v.lab, 48, v.y + 5, 17, 't2'));
  parts.push(`<line class="wait" x1="30" y1="${y - 20}" x2="30" y2="${y + 6}"/><text x="48" y="${y + 4}" class="wait-t">Awaiting sign-off</text>`); y += 28;
  const narrow = svg('team-time', 'narrow', NW, Math.ceil(y), title, desc, parts.join(''));
  write('team-time', wide, narrow, {
    alt: title,
    caption: `The milestones, drawn at build time from page-team.json, status.json and this repository's commits; every commit is under Every step. The cell's work before the request is in the cell's repository.`,
    table_summary: `Every step (${all.length}: the request and each commit)`,
    table: { caption: 'Every step from request to today', head: ['When (UTC)', 'What', 'Commit'], rows: all.map(e => [dayHour(e.at), e.full || e.label, e.h || '']) },
  });
}
console.log(`infographics: themes, disagreements, team-time (wide and narrow SVG) into ${OUT}`);
