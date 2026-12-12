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
- This repository is live on Pages; the vault renders from it at `vault/` (vault head obj-cas-imm-1d0cd084cb58, cell commit e5416af).
- Checked by cl-1.services.conductor (phase 4 pass); replicate.md tried end to end; the newsroom content review is recorded (cell `factcheck/content-review.md`).
- Our view carries the lead's three fixes (Newsroom ead78005871): extracts, not pages; one short quote per piece; figures not yet checked against the pages.
- The PrompTugal package for cl-6.editor is done (13 entries, publish false), with Our contribution and the pt-PT drafts.

- External review round 1 (Perplexity, run by Dinis; relayed by the lead) applied: the gap is "none of the 103 records"; the work came from extracts of each page, not the full pages; the fact-check is the cell's own assessment; "contradicts" is the analyst's call (Pachal and Belton could both come true). The vault root has RECOUNT.md: for each headline number, the file that holds it and a one-line recount command.

- External review round 1, part 2 (relayed by the newsroom): "contradicts" split into incompatible (1), tension (17) and complementary (6), the nine groups now disagreements (1 incompatible, 5 tension, 3 complementary); evidence_type (the type of evidence, not its quality); the 16 checkable predictions frozen with criterion, deadline and evidence allowed; build/ (scripts, pinned refs, versions, brief, prompts) and reviews/ in the vault; a signed hash manifest of the vault head in the cell repo (`cells/predictions-2027/manifests/`).

- Review round 1 complete: the review records (Perplexity, ChatGPT, the newsroom's answers) are in the vault's reviews/; Our view carries its author's approved lines. Final pins for sign-off: vault head obj-cas-imm-1d0cd084cb58, signed manifest `cells/predictions-2027/manifests/vault-wh0vdu7y-obj-cas-imm-1d0cd084cb58.sha256` (cell e5416af, 758 files).

- Plain copy (Dinis, 12 Dec 2026): the site also carries the vault's public files unencrypted at `plain/` (data, analysis, RECOUNT.md, reviews, build, README.md; 575 files), with the signed manifest as `manifest.sha256`, a zip, and a page that checks each file against the manifest (all 575 match at head obj-cas-imm-1d0cd084cb58). Linked from the page: Read the data without sgit (plain copy and zip).

- Design pass 1 (cl-1.design, 12 Dec 2026, applied by predictions.designer; not yet committed by the lead): the page no longer scrolls sideways on a phone; a sticky top bar with the status, one section nav that scrolls inside itself, plainer tile words ("Not yet (awaiting sign-off)", "No serious issues"), "Open the map" as the main action and "Open the encrypted vault (beta)" beside it, dark mode for the whole page, and three charts drawn as SVG at build time from the vault's data: the map (103 predictions in seven themes), the nine disagreements, the team and the time. The changes are in the template (`tools/template/`), ready to be the shared pattern for the other delivery sites, with a new page-width check.

## Next
- Dinis's sign-off (F-0036 phase 6, through cl-1.decisions).
- Page checks the cell cannot do: every quote and "as cited by" figure, the spelling Jorgensen or Jorgenson, Georgia Fort's role.
- Pieces Nieman Lab adds by 17 December: rerun `tools/import_extracts.py` on new extracts, then the build chain.

## Waiting on
- Dinis: sign-off.
