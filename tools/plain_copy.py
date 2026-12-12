#!/usr/bin/env python3
"""F-0036: a plain, unencrypted copy of the vault's public files, for readers without sgit (Dinis, 12 Dec 2026).

Run by tools/build-site.sh after the vault step, on the read-only clone that step already made:
    python3 -I tools/plain_copy.py <vault-clone> <site-dir> <signed-manifest> <read-key> <cell-commit>
Writes <site-dir>/plain/: the listed paths of the vault (data/, analysis/, RECOUNT.md, reviews/, build/, README.md),
manifest.sha256 (the cell's signed manifest, unchanged), predictions-2027-vault-plain.zip (the same files plus the
manifest, deterministic) and index.html (every file with its size, sha256 and whether it matches the signed manifest).
Fails if anything key-like is found in the copy, other than the vault's public read key, which is public by design.
"""
import hashlib, html, json, os, re, shutil, sys, urllib.parse, zipfile

work, site, manifest_path, read_key, cell_commit = sys.argv[1:6]
PATHS = ["data", "analysis", "RECOUNT.md", "reviews", "build", "README.md"]
ZIP_NAME, ZIP_DIR = "predictions-2027-vault-plain.zip", "predictions-2027-vault-plain"
CELL_REPO = "https://github.com/PrompTugal/AgileCell__News__Newsroom"
CELL_DIR = "cells/predictions-2027"
out = os.path.join(site, "plain")

# ---- the vault as the vault step published it
pub = json.load(open(os.path.join(work, ".sg_vault", "publish", "manifest.json")))
vault_id, head = pub["vault_id"], pub["head"]
m = re.match(r"vault-([a-z0-9]+)-(obj-cas-imm-[0-9a-f]+)\.sha256$", os.path.basename(manifest_path))
if not m: sys.exit(f"plain: cannot read the vault id and head from the manifest's name: {manifest_path}")
man_vault, man_head = m.groups()
signed = {}
for line in open(manifest_path, encoding="utf-8"):
    if line.strip():
        h, p = line.rstrip("\n").split("  ", 1)
        signed[p] = h

# ---- copy exactly the listed paths (regular files only; nothing under a .sg folder)
shutil.rmtree(out, ignore_errors=True); os.makedirs(out)
files = []
for top in PATHS:
    src = os.path.join(work, top)
    if not os.path.exists(src): sys.exit(f"plain: {top} is not in the vault clone")
    cand = [src] if os.path.isfile(src) else [os.path.join(r, f) for r, ds, fs in os.walk(src) for f in fs]
    for f in cand:
        rel = os.path.relpath(f, work).replace(os.sep, "/")
        if os.path.islink(f) or not os.path.isfile(f) or any(part.startswith(".sg") for part in rel.split("/")): continue
        dst = os.path.join(out, rel); os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copyfile(f, dst); files.append(rel)
files.sort()

# ---- nothing key-like (fail the build). The public read key is allowed; mentions of a variable name are not keys.
pub_hex = read_key.split("sgit_public_read_", 1)[-1].split(":", 1)[0]
RULES = [
    ("sgit private vault or read key", re.compile(r"sgit_private_(?:vault|read)_")),
    ("sgit legacy key", re.compile(r"\bsgit_(?:vk|rk)1_")),
    ("sgit public read key other than this vault's", re.compile(r"sgit_public_read_([0-9a-f]{16,})"), lambda mm: mm.group(1) != pub_hex),
    ("bare vault key (hex:vault id)", re.compile(r"\b([0-9a-f]{32,}):[a-z0-9]{8}\b"), lambda mm: mm.group(1) != pub_hex),
    ("private key block", re.compile(r"BEGIN [A-Z0-9 ]*PRIVATE KEY")),
    ("OPEN_ROUTER value", re.compile(r"OPEN_ROUTER\w*\s*[=:]\s*[\"']?[A-Za-z0-9_\-]{16,}")),
    ("OpenRouter, OpenAI or Anthropic style key", re.compile(r"\bsk-(?:or-v1-|ant-[a-z0-9]+-|proj-)?[A-Za-z0-9_]{20,}")),
    ("GitHub token", re.compile(r"\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{20,})")),
    ("AWS access key", re.compile(r"\bAKIA[0-9A-Z]{16}\b")),
    ("Slack token", re.compile(r"\bxox[abprs]-[A-Za-z0-9-]{10,}")),
    ("bearer token", re.compile(r"\bBearer\s+[A-Za-z0-9_\-.=]{24,}")),
    ("assigned secret", re.compile(r"(?i)(?:write[_-]?key|api[_-]?key|secret|token|password|passphrase)[\"']?\s*[=:]\s*[\"'][A-Za-z0-9_\-+/=:.]{24,}[\"']")),
]
hits = []
for rel in files:
    text = open(os.path.join(out, rel), "rb").read().decode("latin-1")
    for rule in RULES:
        name, rx, keep = rule[0], rule[1], (rule[2] if len(rule) > 2 else (lambda mm: True))
        for mm in rx.finditer(text):
            if keep(mm): hits.append(f"{rel}:{text.count(chr(10), 0, mm.start()) + 1}: {name}")
if hits:
    shutil.rmtree(out, ignore_errors=True)
    sys.exit("plain: key-like content found, the plain copy is not published:\n  " + "\n  ".join(hits))

# ---- the signed manifest, unchanged, and the zip (sorted, fixed times and modes)
shutil.copyfile(manifest_path, os.path.join(out, "manifest.sha256"))
zpath = os.path.join(out, ZIP_NAME)
with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for rel in files + ["manifest.sha256"]:
        zi = zipfile.ZipInfo(f"{ZIP_DIR}/{rel}", date_time=(1980, 1, 1, 0, 0, 0))
        zi.compress_type, zi.external_attr, zi.create_system = zipfile.ZIP_DEFLATED, 0o644 << 16, 3
        z.writestr(zi, open(os.path.join(out, rel), "rb").read())

# ---- the page
def sha(p): return hashlib.sha256(open(p, "rb").read()).hexdigest()
def size(n): return f"{n:,} B" if n < 10240 else f"{n / 1024:,.1f} KB" if n < 1048576 else f"{n / 1048576:,.1f} MB"
e = html.escape
rows, counts = [], {"match": 0, "differs": 0, "not listed": 0}
for rel in files:
    p = os.path.join(out, rel); h = sha(p)
    st = "not listed" if rel not in signed else "match" if signed[rel] == h else "differs"
    counts[st] += 1
    rows.append(f'<tr><td class="f"><a href="{e(urllib.parse.quote(rel))}">{e(rel)}</a></td><td class="n">{size(os.path.getsize(p))}</td>'
                f'<td><code>{h}</code></td><td class="s-{st.replace(" ", "-")}">{st}</td></tr>')
missing = sorted(p for p in signed if any(p == t or p.startswith(t + "/") for t in PATHS) and p not in set(files))
same_head = head == man_head and vault_id == man_vault
browser = "https://dev.vault.sgraph.ai/#" + urllib.parse.quote(read_key, safe="")
mrel = f"{CELL_DIR}/manifests/{os.path.basename(manifest_path)}"
zsize, zsha = os.path.getsize(zpath), sha(zpath)
msha = sha(os.path.join(out, "manifest.sha256"))
title = "Predictions 2027 vault, plain copy"
# the status pill, as on the delivery page (run from the repository root by tools/build-site.sh)
signed_off = os.path.exists("sign-off.json")
pill, pill_cls = ("Signed off", " ok") if signed_off else ("Awaiting sign-off", "")
desc = f"An unencrypted copy of the public files of vault {vault_id} at head {head}: data, analysis, reviews and build files, with the cell's signed sha256 manifest."
warn = "" if same_head else (
    f'<p class="alert" role="alert"><strong>The vault has moved on.</strong> This copy is of head <code>{e(head)}</code>, '
    f'but the signed manifest is for head <code>{e(man_head)}</code> (vault <code>{e(man_vault)}</code>). Files marked "differs" or '
    f'"not listed" below changed after the signed version.</p>')
summary = (f'{len(files)} files: <strong>{counts["match"]} match</strong> the signed manifest, {counts["differs"]} differ, '
           f'{counts["not listed"]} not listed' + (f'; {len(missing)} listed in the manifest under these folders are not in this copy' if missing else '') + '.')
page = f"""<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'none'; base-uri 'none'; form-action 'none'">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="stylesheet" href="../delivery.css">
<style>
main.plain{{padding-top:2rem}}
.plain h1{{font-size:clamp(1.8rem,5vw,2.6rem)}}
.plain .facts{{display:grid;grid-template-columns:max-content 1fr;gap:.25rem 1rem;margin:1rem 0}}
.plain .facts dt{{font-weight:700}}.plain .facts dd{{margin:0;overflow-wrap:anywhere}}
.plain .alert{{border:2px solid var(--fail);border-radius:var(--radius);padding:.7rem 1rem;background:var(--card)}}
.plain .alert strong{{color:var(--fail)}}
.plain pre{{background:var(--code);padding:.8rem 1rem;border-radius:10px;overflow-x:auto;font-size:.9rem}}
.plain .table{{overflow-x:auto;border:1px solid var(--line);border-radius:var(--radius);background:var(--card)}}
.plain table{{border-collapse:collapse;width:100%;font-size:.85rem}}
.plain th,.plain td{{text-align:left;padding:.35rem .6rem;border-bottom:1px solid var(--line);vertical-align:top}}
.plain th{{position:sticky;top:0;background:var(--card)}}
.plain td.n{{text-align:right;white-space:nowrap}}
.plain td code{{font-size:.75rem;word-break:break-all}}
.plain code{{overflow-wrap:anywhere}}.plain .meta code{{word-break:break-all}}
.plain li,.plain dd,.plain p{{overflow-wrap:anywhere}}
.plain td.f{{overflow-wrap:anywhere}}
@media (max-width:640px){{
  .plain .facts{{grid-template-columns:1fr}}.plain .facts dd{{margin-bottom:.4rem}}
  .plain thead{{position:absolute;left:-9999px}}
  .plain table,.plain tbody,.plain tr,.plain td{{display:block;width:auto}}
  .plain tr{{padding:.45rem .7rem;border-bottom:1px solid var(--line)}}
  .plain td{{border:0;padding:.1rem 0}}
  .plain td.n,.plain td[class^="s-"]{{display:inline-block;text-align:left;margin-right:.8rem}}
  .plain td.n::before{{content:"Size ";color:var(--muted);font-weight:400}}
  .plain td[class^="s-"]::before{{content:"Manifest: ";color:var(--muted);font-weight:400}}
}}
.plain .s-match{{color:var(--done);font-weight:700}}.plain .s-differs{{color:var(--fail);font-weight:700}}.plain .s-not-listed{{color:var(--risk);font-weight:700}}
</style>
</head>
<body>
<a class="skip" href="#main">Skip to the content</a>
<header class="top"><div class="topbar"><p><a class="tb-id" href="../">F-0036</a><span class="tb-title"> · Predictions 2027, plain copy</span></p><p class="pill{pill_cls}">{pill}</p></div></header>
<main id="main" class="plain">
<p class="kicker">F-0036 · the vault's public files, unencrypted · <span class="beta">beta</span></p>
<h1>{e(title)}</h1>
{warn}
<p class="lede">An unencrypted copy of what the vault's public read key already exposes, so anyone can read the data without sgit.</p>
<dl class="facts">
<dt>Vault</dt><dd><code>{e(vault_id)}</code></dd>
<dt>Head of this copy</dt><dd><code>{e(head)}</code></dd>
<dt>Signed manifest</dt><dd>head <code>{e(man_head)}</code>, {len(signed)} files, in cell commit <a href="{CELL_REPO}/commit/{e(cell_commit)}">{e(cell_commit[:7])}</a> (signed with the cell's key)</dd>
<dt>Contents</dt><dd><code>data/</code> (records, corpus.json, graphs, RDF with all.ttl and SPARQL, schema), <code>analysis/</code>, <code>RECOUNT.md</code>, <code>reviews/</code>, <code>build/</code>, <code>README.md</code>. Not here: the infographics, charts, video, PrompTugal images, articles and the vault's app; they are in the encrypted vault.</dd>
</dl>
<h2>Download</h2>
<ul>
<li><a class="dl" href="{ZIP_NAME}">The zip ({size(zsize)})</a> <span class="meta">sha256 <code>{zsha}</code></span></li>
<li><a href="manifest.sha256">manifest.sha256</a>: the cell's signed manifest, unchanged <span class="meta">(sha256 <code>{msha}</code>; the same file as <a href="{CELL_REPO}/blob/{e(cell_commit)}/{e(mrel)}">{e(os.path.basename(manifest_path))}</a> in the cell's repository)</span></li>
</ul>
<h2>Verify it</h2>
<p>Unzip it and check every file against the signed manifest. The manifest lists the whole vault, so <code>--ignore-missing</code> skips the files that are not in this plain copy (images, video, the app):</p>
<pre>unzip {ZIP_NAME}
cd {ZIP_DIR}
sha256sum -c manifest.sha256 --ignore-missing</pre>
<p>Each line should end in OK. To check the manifest itself, see that commit <a href="{CELL_REPO}/commit/{e(cell_commit)}">{e(cell_commit[:7])}</a> is signed with the key published in the cell's <code>site/keys/</code>.</p>
<h2>The encrypted vault</h2>
<ul>
<li><a href="../vault/">This site's copy of the vault</a> (<code>./vault/</code>), which sgit can clone with the public read key</li>
<li><a href="{e(browser)}">The vault in the vault browser</a> (beta)</li>
</ul>
<h2>Every file</h2>
<p>{summary}</p>
<div class="table" tabindex="0" role="region" aria-label="Every file in the plain copy, with its size, sha256 and whether it matches the signed manifest"><table>
<thead><tr><th scope="col">File</th><th scope="col">Size</th><th scope="col">sha256</th><th scope="col">In signed manifest</th></tr></thead>
<tbody>
{chr(10).join(rows)}
</tbody></table></div>
<p class="meta">Built from a read-only clone of the vault with its public read key. No write key is used or held.</p>
<p><a href="../">Back to the delivery page</a></p>
</main>
</body>
</html>
"""
open(os.path.join(out, "index.html"), "w", encoding="utf-8").write(page)
tot = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(out) for f in fs)
print(f"plain: {len(files)} files ({counts['match']} match, {counts['differs']} differ, {counts['not listed']} not listed"
      f"{', ' + str(len(missing)) + ' listed but missing' if missing else ''}), zip {size(zsize)}, {tot / 1e6:.1f} MB into _site/plain/"
      + ("" if same_head else f"; WARNING: vault head {head} is not the signed manifest's head {man_head}"))
