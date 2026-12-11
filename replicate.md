# Replicate F-0036

Everything is rebuilt from the lead's extracts with the cell's own tools, in PrompTugal/AgileCell__News__Newsroom `cells/predictions-2027/tools/`. Run each from the cell folder.

Needs: Python 3 with rdflib, Node 22 with Playwright (Chromium), ffmpeg, the Inter font, sgit-ai 0.27.0 (`pip install sgit-ai==0.27.0`). Only the infographics need a paid key (OpenRouter, read from `OPEN_ROUTER_KEY`, never written).

1. Records: `python3 tools/import_extracts.py <extracts-dir> --commit 28892c9f32f` (the extracts: SGit-AI/SGit-AI__Website__Newsroom `admin/notes/2026-12-11__predictions-2027/extracts/` at 28892c9f32f).
2. Check them: `python3 tools/validate_records.py`.
3. Corpus: `python3 tools/build_corpus.py`.
4. Analysis: `python3 analysis/build.py` (reads the analyst's judgement in `analysis/judgement/`).
5. Graphs: `python3 tools/build_graphs.py`, then `python3 tools/to_turtle.py`; queries: `python3 tools/run_sparql.py`.
6. Fact-check: `python3 tools/factcheck.py --extracts <extracts-dir> --digest <digest.md>` (against the lead's extracts and digest; fetches nothing).
7. Charts: `python3 tools/charts.py`.
8. Infographics (paid, about 0.04 USD each): `python3 tools/infographics.py --model google/gemini-nano-banana-3`.
9. Video: `python3 tools/make_video.py`.
10. Vault tree: `python3 tools/build_vault.py <vault-working-tree>`; then commit and push it with sgit (needs the write key, which is sealed to cl-1.maestro).
11. Delivery tree: `python3 tools/build_delivery.py <vault-clone> <out>`: the vault published as static files. This repository does the same in `tools/build-site.sh`, at build time.

## Rebuild this site

```
bash tools/build-site.sh      # the page (Factory template, checked), then the vault into _site/vault/
```

The build clones the vault read-only from https://dev.send.sgraph.ai with its read key, runs `sgit publish --visibility public --layout flat --yes .` in the clone, and copies the published surface and every object in its `manifest.json` into `_site/vault/`. The read key is public by design: the vault publishes it itself (the read-key file in its publish folder, served at `vault/` on this site) and the cell records it in `cell.json`. It reads the vault and cannot change it, so it sits in the build script. No write key is in this repository.

## Clone the vault from the site

```
sgit clone sgit_public_read_4949ab03345f9a5eaf057b6e34d52bd7147a3e43c21528d0c113bb5b6c67a691:wh0vdu7y predictions-2027 --transport static --base-url https://sovereignweb-site.github.io/Site__Delivery__F-0036__Predictions-2027/vault
```

Tried on 11 Dec 2026 against a local copy of the built site (`python3 -m http.server`): README.md, app.json and index.html came back.
