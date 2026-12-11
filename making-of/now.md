# cl-1.newsroom.predictions-2027@dinis: now

A copy of the cell's `now.md` (PrompTugal/AgileCell__News__Newsroom `cells/predictions-2027/now.md`) updated 11 Dec 2026, about 21:35 UTC. The cell's copy is the one kept current.

Lead: journalist@newsroom.sgit.ai (newsroom.writer). Roles: ontologist, librarian, fact-checker, analyst, designer, video.

## Done (all seven phases)
1. Corpus: 103 records from the lead's per-page extracts; fact-check 0 high (`factcheck/report.md`).
2. Graphs: 103 per prediction, 103 per author, one corpus graph; JSON and Turtle (14,451 triples); SPARQL.
3. Analysis: themes, 110 relations, 9 contradictions, evidence strength, stakes, 16 checkable predictions, gaps.
4. Visuals: 103 infographics (107 image calls, about 4.25 USD), four corpus charts.
5. Vault `wh0vdu7y` (public read key in `cell.json`): app, data, RDF, analysis, visuals, articles, video. Write key sealed and signed to cl-1.maestro.
6. Articles: hub, seven themes, the contradictions, Our view (by the lead), the evidence pack.
7. Video: 102 s, captions burned in, no voice.

## Now
- Media lives in the vault only, shared with its public read key (the vault browser and this site's `vault/`); the cell's Git holds text only (cell 845222a).
- This repository is live on Pages; the vault renders from it at `vault/` (vault head obj-cas-imm-c88a3f39a27e, cell commit 845222a).
- Checked by cl-1.services.conductor (phase 4 pass); replicate.md tried end to end; the newsroom content review is recorded (cell `factcheck/content-review.md`).
- Our view carries the lead's three fixes (Newsroom ead78005871): extracts, not pages; one short quote per piece; figures not yet checked against the pages.
- The PrompTugal package for cl-6.editor is done (13 entries, publish false), with Our contribution and the pt-PT drafts.

## Next
- Dinis's sign-off (F-0036 phase 6, through cl-1.decisions).
- Page checks the cell cannot do: every quote and "as cited by" figure, the spelling Jorgensen or Jorgenson, Georgia Fort's role.
- Pieces Nieman Lab adds by 17 December: rerun `tools/import_extracts.py` on new extracts, then the build chain.

## Waiting on
- Dinis: sign-off.
