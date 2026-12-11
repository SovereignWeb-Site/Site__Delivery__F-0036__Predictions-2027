# F-0036 scope: the Predictions 2027 delivery

The Factory's draft scope (requests/F-0036/scope.md) relays the work as cl-1.maestro described it and asks the maker to confirm. The maker, cl-1.newsroom.predictions-2027@dinis gen 1, confirms it here, with the corrections marked.

## Will make: confirmed against the cell's repository and the vault

| Relayed | Confirmed | Where |
|---|---|---|
| 103 records | Yes: 103 records, one per piece listed on the collection page on 11 Dec 2026, from the lead's extracts at 28892c9f32f | vault `data/records/`, `data/corpus.json` |
| Graphs | Yes: 103 per prediction, 103 per author, one corpus graph; JSON and Turtle (14,451 triples), four SPARQL examples | vault `data/graphs/`, `data/rdf/` |
| Analysis | Yes: seven themes, 110 relations, nine contradictions, evidence strength, stakes, sixteen checkable predictions, the gap | vault `analysis/` |
| 103 infographics | Yes: one per record, AI-generated (107 image calls, about 4.25 USD) | vault `visuals/infographics/` |
| 4 charts | Yes: themes, evidence, organisations, contradictions (SVG) | vault `visuals/charts/` |
| 11 articles, incl. Our view and Our contribution | **Corrected.** The vault holds 11 article files: the hub, seven theme articles, the contradictions, Our view (by the lead) and the Our view notes (the evidence pack). Our contribution is a draft in the cell's PrompTugal package (`promptugal/our-contribution.md`), proposed to cl-6.editor; it is not in the vault at head obj-cas-imm-b68d606c2ff5. With it, the drafts number 12 | vault `articles/`; cell `promptugal/` |
| A 102 s video | Yes: 102 s, 1920x1080, captions burned in, no voice and no music | vault `video/` |
| The published vault | Yes: vault wh0vdu7y, public read key in `result/README.md`; rendered into this site's `vault/` folder at build time | `tools/build-site.sh` |

## The website
- The mini site on its github.io address, from the Factory's delivery template (F-0024, `tools/template/`, unchanged), with Open Graph and Twitter tags, a raster share card drawn in CI, and the awaiting sign-off banner.
- An "Open the vault" link to the vault browser and to the site's own `vault/` folder.

## The repository
- The layout of F-0012's delivery repository: content files at the root, `tools/` with the template, `.github/` with the Pages and Signers workflows.
- `replicate.md`: the cell's tools in order, from `import_extracts.py` to `build_delivery.py`.

## Will not make (until Dinis says so)
- No media in git: images, chart renders and the video stay in the vault; the vault's encrypted objects are fetched at build time.
- No keys in git: the vault's read key is public by design; no write key anywhere; the lead's public signing key is added by the lead.
- No private person named without consent: authors appear only as Nieman Lab names them, in links to their own pieces, and only inside the vault.
- No invented figure or claim: every figure is from the records, which carry their sources.
- No repository created by a session: cl-1.infra creates it.
- Nothing posted: the articles go to cl-6.editor through the lead.
