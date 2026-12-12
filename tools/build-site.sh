#!/usr/bin/env bash
# Builds this delivery's page with the F-0024 template (tools/template/), without editing the delivery's own files:
# the record (request.json, status.json, models.json, flow.md, ...) is copied to a scratch folder, page.json (the page
# text, F-0024 d6: cl-4.workshop.copywriter's fields, consent limits kept) is laid over delivery.json there, and the
# page is built into _site/ and checked. Media and prompts in full appear only once the delivery is signed off.
#   bash tools/build-site.sh            -> _site/
# F-0036 adds steps around the template's build and check: the vault is cloned read-only (before the build, for the
# charts), published as static files and copied into _site/vault/, and its public files are
# copied unencrypted into _site/plain/ with the signed manifest and a zip (tools/plain_copy.py; see the end of this file).
#   SKIP_VAULT=1 bash tools/build-site.sh   -> the page only, without the vault (and without the three charts)
# Design pass 1 (cl-1.design, 12 Dec 2026): the page's three charts (tools/infographics.mjs) are drawn from the vault's
# data, so the read-only vault clone now runs BEFORE the template's build and check, and the charts are written into
# the scratch copy, where the template inlines them and check.mjs checks them with the rest of the page. Publishing
# the vault into _site/vault/ and the plain copy still run after check.mjs, as before (the vault's own index.html is
# the vault's app, not a page of this template); tools/template/width.mjs then checks plain/index.html at phone widths.
set -euo pipefail
cd "$(dirname "$0")/.."
B=$(mktemp -d); trap 'rm -rf "$B"' EXIT
tar --exclude=./.git --exclude=./_site --exclude=./tools --exclude=./site -cf - . | tar -xf - -C "$B"
node -e '
const fs=require("fs"),p=process.argv[1];
const base=fs.existsSync(p+"/delivery.json")?JSON.parse(fs.readFileSync(p+"/delivery.json","utf8")):{};
const page=JSON.parse(fs.readFileSync("page.json","utf8"));
fs.writeFileSync(p+"/delivery.json",JSON.stringify({...base,...page},null,1));' "$B"
# page-team.json (optional): the team.json the template reads, for a delivery whose record has none yet.
[ -f page-team.json ] && [ ! -f "$B/team.json" ] && cp page-team.json "$B/team.json"
# page-checks.md (optional): the checks.md the template reads, for a delivery whose record has none yet.
[ -f page-checks.md ] && [ ! -f "$B/checks.md" ] && cp page-checks.md "$B/checks.md"
# page-redact.json (optional): [{"file": "checks.md", "match": "regex", "note": "..."}]: in the scratch copy only, each
# line of that file matching the regex becomes the note, or is dropped when the note is "" (left out of the public page).
if [ -f page-redact.json ]; then node -e '
const fs=require("fs"),p=process.argv[1];
for (const r of JSON.parse(fs.readFileSync("page-redact.json","utf8"))) {
  const f=p+"/"+r.file; if (!fs.existsSync(f)) continue; const re=new RegExp(r.match,"i");
  fs.writeFileSync(f, fs.readFileSync(f,"utf8").split("\n").filter(l=>!(re.test(l)&&r.note==="")).map(l=>re.test(l)?(l.match(/^(\s*(?:[-*]|\d+\.)\s+)/)||["",""])[1]+(r.note||"(withheld until Dinis has heard it)"):l).join("\n"));
}' "$B"; fi

# ---- F-0036: the read-only vault clone (see below for what it is used for) and the three charts drawn from it
VAULT_READ_KEY="${VAULT_READ_KEY:-sgit_public_read_4949ab03345f9a5eaf057b6e34d52bd7147a3e43c21528d0c113bb5b6c67a691:wh0vdu7y}"
VAULT_SERVER="${VAULT_SERVER:-https://dev.send.sgraph.ai}"
SGIT_VERSION=0.27.0
V=$(mktemp -d); trap 'rm -rf "$B" "$V"' EXIT
if [ "${SKIP_VAULT:-}" != 1 ]; then
  command -v sgit >/dev/null || { echo "vault: sgit is not installed (pip install sgit-ai==$SGIT_VERSION)" >&2; exit 1; }
  sgit --version | grep -q "v$SGIT_VERSION" || echo "warning: tested with sgit-ai $SGIT_VERSION, found $(sgit --version)" >&2
  ( cd "$V" && sgit clone "$VAULT_READ_KEY" vault --base-url "$VAULT_SERVER" >/dev/null )
  node tools/infographics.mjs "$V/vault" "$B/infographics" "$PWD"
fi

rm -rf _site
BUILD_COMMIT="$(git rev-parse HEAD 2>/dev/null || true)" node tools/template/build.mjs "$B" --out "$PWD/_site"
node tools/template/check.mjs "$PWD/_site" "$B"

# ---- F-0036: the vault, rendered from this repository without committing its encrypted objects (about 90 MB).
# The same logic as tools/build_delivery.py in PrompTugal/AgileCell__News__Newsroom cells/predictions-2027:
# clone the vault read-only, `sgit publish --visibility public --layout flat`, then copy the published surface
# (index.html, cover.json, manifest.json, the public read-key file) and every object its manifest lists into
# _site/vault/. Anyone can then clone it from the site:
#   sgit clone <read key> <dir> --transport static --base-url <site>/vault
# The read key is public by design: the vault publishes it itself (the read-key file in its publish folder) and the
# cell records it in cell.json. It opens the vault for reading only; no write key is anywhere in this repository.
# Publishing runs after check.mjs on purpose: the vault's own index.html is the vault's app, not a page of this template.
[ "${SKIP_VAULT:-}" = 1 ] && { echo "vault: skipped (SKIP_VAULT=1)"; exit 0; }
( cd "$V/vault" && rm -rf .sg_vault/publish && sgit publish --visibility public --layout flat --yes . >/dev/null )
python3 -I - "$V/vault" "$PWD/_site/vault" <<'PY'
import json, os, shutil, sys
work, out = sys.argv[1], sys.argv[2]
pub = os.path.join(work, ".sg_vault", "publish")
m = json.load(open(os.path.join(pub, "manifest.json")))
shutil.rmtree(out, ignore_errors=True); os.makedirs(out)
for name in os.listdir(pub):
    shutil.copy2(os.path.join(pub, name), os.path.join(out, name))
for o in m["objects"]:
    dst = os.path.join(out, o["file_id"])
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    shutil.copy2(os.path.join(work, ".sg_vault", o["file_id"]), dst)
open(os.path.join(out, ".nojekyll"), "w").close()
size = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(out) for f in fs)
print(f"vault: {m['vault_id']} head {m['head']}, {len(m['objects'])} objects, {size / 1e6:.1f} MB into _site/vault/")
PY

# ---- F-0036: a plain, unencrypted copy of the vault's public files in _site/plain/ (Dinis, 12 Dec 2026), from the same
# read-only clone: data/, analysis/, RECOUNT.md, reviews/, build/ and README.md, the cell's signed manifest
# (manifests/, a verbatim copy from cell commit e5416af) as manifest.sha256, a zip of both, and index.html with every
# file's size, sha256 and whether it matches the manifest. The build fails if anything key-like is in the copy.
PLAIN_MANIFEST="${PLAIN_MANIFEST:-manifests/vault-wh0vdu7y-obj-cas-imm-1d0cd084cb58.sha256}"
PLAIN_MANIFEST_COMMIT="${PLAIN_MANIFEST_COMMIT:-e5416afd4f4f8cd2f7eef1306b8e2577042f7503}"
python3 -I tools/plain_copy.py "$V/vault" "$PWD/_site" "$PLAIN_MANIFEST" "$VAULT_READ_KEY" "$PLAIN_MANIFEST_COMMIT"
# the plain copy's page is made after check.mjs, so its width at phone sizes is checked here (design pass 1)
node tools/template/width.mjs "$PWD/_site" plain/index.html
