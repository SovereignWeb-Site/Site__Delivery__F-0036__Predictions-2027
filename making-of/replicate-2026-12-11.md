# F-0036 replicate.md: replication from clean clones

- Run by: predictions.fact-checker (cl-1.newsroom.predictions-2027@dinis)
- Started: Fri Dec 11 21:14:52 UTC 2026 (`date -u`); finished about 21:45 UTC
- Folder: /tmp/claude-0/s/867753328488/scratchpad/replicate/ (each clone made after `find . -maxdepth 1 -name '*:*'`, which found nothing)
- Nothing was committed or pushed, no remote vault was written, nobody was contacted. The only key used is the public read key.

## Commits used

| Repository | How | Commit |
|---|---|---|
| SovereignWeb-Site/Site__Delivery__F-0036__Predictions-2027 (dev) | `git clone --depth 1 -b dev` | 577a30e8f715d8352d2bf189e5312a1a7349333f |
| PrompTugal/AgileCell__News__Newsroom (dev) | `git clone --depth 1 -b dev` | 76bd8879dd6f57e5d0d5dfe99bf49f8cbad36625 |
| SGit-AI/SGit-AI__Website__Newsroom | blobless sparse clone, checkout `28892c9f32f` | 28892c9f32fb77663df20e56a0dc87b35c1189c5 (extracts: 104 files, 103 pieces; digest.md) |
| Vault wh0vdu7y | read-only, via the build and via a static clone | head obj-cas-imm-b68d606c2ff5 |

Tools: Python 3 + rdflib 7.6.0, Node v22.23.5, Playwright 1.63.0 (Chromium in /opt/pw-browsers), ffmpeg 6.1.1, Inter font, sgit-ai v0.27.0.

## Steps (run from newsroom `cells/predictions-2027/`)

| # | Step | Result | Notes |
|---|---|---|---|
| 1 | `import_extracts.py <extracts> --commit 28892c9f32f` | pass | 103 records, 103 listed, 0 pending; `corpus/records/` byte-identical to committed |
| 2 | `validate_records.py` | pass | 103 records, 0 errors, 0 warnings |
| 3 | `build_corpus.py` | pass | 103 records; `corpus.json` differs only in `built_at` (sha256 without built_at identical: 2847bee4...); `index.md` only the Built timestamp |
| 4 | `analysis/build.py` | pass | analysis files identical; themes 8/11/15/22/15/36/20, 110 relations, 9 contradictions, 16 checkable |
| 5 | `build_graphs.py`, `to_turtle.py`, `run_sparql.py` | pass | graphs identical; all.ttl 14451 triples, sha256 identical; SPARQL rows 16/24/7/54; run_sparql takes about 5 minutes (shared-organisations.rq) |
| 6 | `factcheck.py --extracts --digest` | pass | high 0, medium 27, low 63, info 119, 14 digest disagreements (as page-checks.md says); `report.md` identical, `report.json` differs only in the two absolute input paths |
| 7 | `charts.py` | pass | 4 SVGs byte-identical |
| 8 | `infographics.py --model google/gemini-nano-banana-3` | not replicated: needs OPEN_ROUTER_KEY (paid) | as written, without a key it exits 2 even though all 103 PNGs exist and nothing would be generated; `--dry-run --force` builds all 103 prompts; committed PNGs = vault PNGs (103, identical); calls.jsonl lists 107 paid calls |
| 9 | `make_video.py` | pass | explainer.mp4 (102.0 s) and .srt byte-identical (mp4 sha256 57e6a33e...) |
| 10 | `build_vault.py <tree>` | pass (build); not replicated: commit and push need the write key | tree vs static clone of the vault: identical except `built_at` in data/corpus.json and the inlined data in index.html |
| 11 | `build_delivery.py <vault-clone> <out>` | pass | run on the static clone: identical to the site's `_site/vault/` except an extra README.md that build-site.sh does not write |
| site | `bash tools/build-site.sh` (with vault) | pass | template check: `ok: 1 page(s), 4 files; awaiting sign-off, banner shown`; vault wh0vdu7y head obj-cas-imm-b68d606c2ff5, 1551 objects, 90.5 MB; many `[batch_read] ... refused (Lambda limit)` retries and two S3 fallbacks, all recovered |
| clone | static clone from the built site (`python3 -m http.server` on 127.0.0.1:8765, stopped after) | pass | 662 files: 103 records, 103 infographics, 4 charts, 11 articles, video (3 files) |

## Comparisons

| What | Rebuilt | Committed / published | Match |
|---|---|---|---|
| records | 103 | 103 | yes, byte-identical |
| corpus/corpus.json sha256 | 48b1541b...c0c9 | cab76124...dfa1 | no, `built_at` only; identical otherwise |
| graphs/all.ttl sha256 | d9528d15...f3a3 | d9528d15...f3a3 (cell and vault data/rdf/all.ttl) | yes |
| analysis counts | as committed | as committed | yes |
| fact-check counts | 0/27/63/119 | 0/27/63/119 | yes |
| video sha256 | 57e6a33e... | 57e6a33e... (cell and vault) | yes |
| site index.html sha256 | e24a5d03...850e | live Pages page e24a5d03...850e | yes |
| vault manifest | head b68d606c2ff5, 1551 objects | live Pages manifest: same head, same 1551 file_ids | yes |
| site check | ok, awaiting sign-off, banner shown | same (page-checks) | yes |

## Where replicate.md is wrong, missing or ambiguous

1. The newsroom commit is not pinned, and "the cell folder" is not named as a path.
2. The extracts commit is short (28892c9f32f): a shallow fetch needs the full sha; no fetch recipe is given.
3. Step 6 does not say where the digest is (same commit, `admin/notes/2026-12-11__predictions-2027/digest.md`). factcheck.py's defaults point at `/home/user/newsroom-src/...`, so the flags are required.
4. Step 3 and 10 outputs carry a `built_at` timestamp, so sha256 of corpus.json, data/corpus.json and the vault index.html never match; the doc gives no way to compare.
5. Step 1 reads `analysis/themes.json`, the output of step 4: the records depend on the committed analysis (stable here: 0 changes), not said.
6. Step 5's `run_sparql.py` takes about 5 minutes; not said.
7. Step 8 as written fails (exit 2) without a key even when nothing is to be made; no unpaid path is given.
8. Step 10 needs a vault working tree but does not say how to compare without the write key.
9. Step 11 and build-site.sh are said to do "the same"; build_delivery.py also writes README.md.
10. "README.md, app.json and index.html came back" understates the static clone: the whole tree (662 files) comes back.
11. "Needs" does not list network access to dev.send.sgraph.ai for the build, nor that Playwright is needed by both the video and the site template.

## Suggested text for replicate.md

Replace the first paragraph with:

> Everything is rebuilt from the lead's extracts with the cell's own tools: PrompTugal/AgileCell__News__Newsroom, branch dev (tested at 76bd8879dd6f), folder `cells/predictions-2027/`. Run each command from that folder. Inputs: SGit-AI/SGit-AI__Website__Newsroom at 28892c9f32fb77663df20e56a0dc87b35c1189c5, folder `admin/notes/2026-12-11__predictions-2027/` (`extracts/` and `digest.md`). A small fetch:
> ```
> git clone --filter=blob:none --no-checkout --sparse https://github.com/SGit-AI/SGit-AI__Website__Newsroom website
> cd website && git sparse-checkout set admin/notes/2026-12-11__predictions-2027/extracts && git checkout 28892c9f32fb77663df20e56a0dc87b35c1189c5
> ```

Replace "Needs:" with:

> Needs: Python 3 with rdflib, Node 22 with Playwright and Chromium (video and the site's page check), ffmpeg, the Inter font, sgit-ai 0.27.0 (`pip install sgit-ai==0.27.0`), and HTTPS to dev.send.sgraph.ai for the vault step. Only the infographics need a paid key (OpenRouter, read from `OPEN_ROUTER_KEY`, never written).

Step 1, add: "Reads `analysis/themes.json` (the analyst's assignments win over the tag map), so the committed analysis is an input."

Step 3, add: "`corpus.json` and `index.md` carry a build time (`built_at`); compare them without it, e.g. `python3 -c 'import json,hashlib;d=json.load(open(\"corpus/corpus.json\"));d.pop(\"built_at\");print(hashlib.sha256(json.dumps(d,sort_keys=True).encode()).hexdigest())'` -> 2847bee45c39d0a740f342de0f1f2f76fc082726e4c522020ffe8af01e74d203. `graphs/all.ttl` is byte-stable: d9528d158df0687adb373e3186f9d3468bc57734b5e66cb15e3f7e73fcbbf3a3."

Step 5, add: "`run_sparql.py` takes about five minutes (shared-organisations.rq); expected rows 16, 24, 7, 54."

Step 6, replace with: "`python3 tools/factcheck.py --extracts <notes>/extracts --digest <notes>/digest.md`, where `<notes>` is `admin/notes/2026-12-11__predictions-2027` at the same commit (both flags are required). Expected: high 0, medium 27, low 63, info 119; `report.json` records the input paths, so only `report.md` compares byte for byte."

Step 8, add: "Without a key, skip this step: the 103 PNGs are committed and are the ones in the vault (`--dry-run --force` prints the 103 prompts and calls nothing). Without `--force` existing PNGs are skipped, but the script still exits 2 when the key is unset."

Step 10, add: "Without the write key, build the tree into a scratch folder and compare it with a read-only clone of the vault: only `built_at` (in `data/corpus.json` and the data inlined in `index.html`) differs."

Step 11, add: "`build-site.sh` does the same except that it does not write `README.md`."

Replace the last line with:

> Tried on 11 Dec 2026 against a local copy of the built site (`python3 -m http.server`): the whole vault came back (662 files, head obj-cas-imm-b68d606c2ff5): 103 records, 103 infographics, 4 charts, 11 articles, the video.
