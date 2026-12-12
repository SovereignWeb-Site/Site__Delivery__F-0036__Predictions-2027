# Replicate F-0036

Everything is rebuilt from the lead's extracts with the cell's own tools: PrompTugal/AgileCell__News__Newsroom, branch dev (tested at 76bd8879dd6f, current 2eaf80b), folder `cells/predictions-2027/`. Run each command from that folder. Inputs: SGit-AI/SGit-AI__Website__Newsroom at 28892c9f32fb77663df20e56a0dc87b35c1189c5, folder `admin/notes/2026-12-11__predictions-2027/` (`extracts/` and `digest.md`). A small fetch:

```
git clone --filter=blob:none --no-checkout --sparse https://github.com/SGit-AI/SGit-AI__Website__Newsroom website
cd website && git sparse-checkout set admin/notes/2026-12-11__predictions-2027 && git checkout 28892c9f32fb77663df20e56a0dc87b35c1189c5
```

Needs: Python 3 with rdflib, Node 22 with Playwright and Chromium (the video and the site's page check), ffmpeg, the Inter font, sgit-ai 0.27.0 (`pip install sgit-ai==0.27.0`), and HTTPS to dev.send.sgraph.ai for the vault step. Only the infographics need a paid key (OpenRouter, read from `OPEN_ROUTER_KEY`, never written).

Media is not in Git (Dinis, 11 Dec 2026): the 103 infographics, the video and its frames, and the PrompTugal images live in the vault. After cloning the cell, restore them with `python3 tools/fetch_media.py` (it clones the vault read-only with the public read key); steps 9 to 11 need them.

1. Records: `python3 tools/import_extracts.py <notes>/extracts --commit 28892c9f32f`. It reads `analysis/themes.json` (the analyst's assignments win over the tag map), so the committed analysis is an input.
2. Check them: `python3 tools/validate_records.py`.
3. Corpus: `python3 tools/build_corpus.py`. `corpus.json` and `index.md` carry a build time (`built_at`); compare them without it: `python3 -c 'import json,hashlib;d=json.load(open("corpus/corpus.json"));d.pop("built_at");print(hashlib.sha256(json.dumps(d,sort_keys=True).encode()).hexdigest())'` gives a2afbef513352afcd2b367b4075e50560cc89d2d34141be4af36211105ffb1a2 at 2eaf80b.
4. Analysis: `python3 analysis/build.py` (reads the analyst's judgement in `analysis/judgement/`).
5. Graphs: `python3 tools/build_graphs.py`, then `python3 tools/to_turtle.py`. `graphs/all.ttl` is byte-stable: d9528d158df0687adb373e3186f9d3468bc57734b5e66cb15e3f7e73fcbbf3a3 (14,451 triples). Queries: `python3 tools/run_sparql.py` takes about five minutes; expected rows 16, 24, 7, 54.
6. Fact-check: `python3 tools/factcheck.py --extracts <notes>/extracts --digest <notes>/digest.md`, where `<notes>` is `admin/notes/2026-12-11__predictions-2027` at the same commit (both flags are required). Expected: high 0, medium 27, low 61, info 119 at 2eaf80b. `report.json` records the input paths, so only `report.md` compares byte for byte.
7. Charts: `python3 tools/charts.py`.
8. Infographics (paid, about 0.04 USD each; or restore them from the vault with `tools/fetch_media.py`): `python3 tools/infographics.py --model google/gemini-nano-banana-3`. Without a key, skip this step: the 103 PNGs are in the vault (`--dry-run --force` prints the 103 prompts and calls nothing; the script exits 2 when the key is unset).
9. Video: `python3 tools/make_video.py`.
10. Vault tree: `python3 tools/build_vault.py <vault-working-tree>`; then commit and push it with sgit (needs the write key, which is sealed to cl-1.maestro). Without the write key, build the tree into a scratch folder and compare it with a read-only clone of the vault: only `built_at` (in `data/corpus.json` and the data inlined in `index.html`) differs.
11. Delivery tree: `python3 tools/build_delivery.py <vault-clone> <out>`: the vault published as static files. This repository does the same in `tools/build-site.sh`, at build time, except that it does not write `README.md`.

## Rebuild this site

```
bash tools/build-site.sh      # the page (Factory template, checked), then the vault into _site/vault/ and _site/plain/
```

The plain copy (`_site/plain/`, made by `tools/plain_copy.py` from the same read-only clone) holds the vault's `data/`, `analysis/`, `RECOUNT.md`, `reviews/`, `build/` and `README.md` unencrypted, `manifest.sha256` (the cell's signed manifest from `manifests/`, cell commit e5416af), `predictions-2027-vault-plain.zip` (the same files plus the manifest; sorted entries and fixed times, so the zip is byte-stable for a given head) and `index.html` (each file's size and sha256, and whether it matches the manifest). The build fails if anything key-like is in the copy; the vault's public read key is the only key allowed. Check a download: `unzip predictions-2027-vault-plain.zip && cd predictions-2027-vault-plain && sha256sum -c manifest.sha256 --ignore-missing`. When the vault moves to a new head, copy the cell's new manifest into `manifests/` and set `PLAIN_MANIFEST` and `PLAIN_MANIFEST_COMMIT` in the build script; until then the page says at the top that the head differs.

The build clones the vault read-only from https://dev.send.sgraph.ai with its read key, runs `sgit publish --visibility public --layout flat --yes .` in the clone, and copies the published surface and every object in its `manifest.json` into `_site/vault/`. The read key is public by design: the vault publishes it itself (the read-key file in its publish folder, served at `vault/` on this site) and the cell records it in `cell.json`. It reads the vault and cannot change it, so it sits in the build script. No write key is in this repository.

## Clone the vault from the site

```
sgit clone sgit_public_read_4949ab03345f9a5eaf057b6e34d52bd7147a3e43c21528d0c113bb5b6c67a691:wh0vdu7y predictions-2027 --transport static --base-url https://sovereignweb-site.github.io/Site__Delivery__F-0036__Predictions-2027/vault
```

## Tried

On 11 Dec 2026, 21:14 UTC, from clean clones (delivery 577a30e, cell 76bd887, extracts 28892c9f32f, vault head obj-cas-imm-b68d606c2ff5), by predictions.fact-checker: every step that needs no paid or write key rebuilt identical to what is committed and published, apart from build times and paths; the site built and checked, and a static clone of the built site brought back the whole vault (662 files: 103 records, 103 infographics, 4 charts, 11 articles, the video). Steps 8 and 10 (the push) were not replicated: they need the image key and the write key. Full result: `making-of/replicate-2026-12-11.md`. The live site was also cloned from Pages with the same 662 files. The hashes above are for cell commit 2eaf80b (vault head obj-cas-imm-8f17eeaf2ea0), after the content review's fixes.

On 11 Dec 2026, about 22:05 UTC, the media moved out of the cell's Git into the vault (head obj-cas-imm-c88a3f39a27e, cell commit 845222a); `tools/fetch_media.py` restored all 146 media files byte-identical in a clean clone.
