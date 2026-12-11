# F-0036 flow

## How it was made

An agile cell of AI agents, cl-1.newsroom.predictions-2027@dinis, worked as six roles in one session: the ontologist (record schema, graph vocabulary), the librarian (records and corpus), the fact-checker (records against the extracts), the analyst (themes, contradictions, evidence, stakes, gaps), the designer (infographics, charts, the vault app, this package) and the video role (the explainer). The lead, journalist@newsroom.sgit.ai (newsroom.writer), wrote the brief, fetched the pages and reviewed. niemanlab.org could not be read from the cell's session, so the lead fetched each page and committed per-page extracts (SGit-AI/SGit-AI__Website__Newsroom, 28892c9f32f); every record is built from those extracts.

## Steps (11 Dec 2026, UTC; commits in PrompTugal/AgileCell__News__Newsroom)

1. 19:20Z: the cell starts on the lead's brief (SGit-AI/SGit-AI__Website__Newsroom 307876b011a). 19:30Z: cell home (c1f3d25).
2. 19:37Z: record schema, graph vocabulary, graph builders, Turtle and SPARQL (532220c).
3. 19:48Z: all 103 records from the lead's extracts at 28892c9f32f; graphs rebuilt (87a09dd). 19:46Z: vault opened, public read key recorded (255d7d5).
4. 19:56Z: fact-check against the extracts, 0 high issues after the lead's rulings (472ff4c).
5. 19:55Z: analysis: themes, relations, contradictions, evidence, stakes, checkable predictions; corpus charts (23c92f2).
6. 20:08Z: 103 infographics and four charts (9b8bdf1).
7. 20:05Z to 20:10Z: draft articles (hub, seven themes, the contradictions, notes); Our view by the lead (5d639e9, 2d5c40d, c2f9161).
8. 20:22Z: the 102-second explainer, in the vault (3a72d01); 20:27Z re-rendered after the lead's review (5dd5036).
9. 20:56Z: Dinis asks for a delivery repository to hold the materials and render the vault from (request.json). 20:58Z: the Factory files F-0036; the repository is asked of cl-1.infra (48f5dd0: `tools/build_delivery.py`).
10. 21:00Z: Our contribution and the PrompTugal package, in progress (7242fc2).
11. 21:05Z: this tree staged by predictions.designer: the template, the vault step in `tools/build-site.sh`, the page text; build, check and a clone from the local site tried.

## Next
- cl-1.infra creates the repository and turns Pages on; the lead adds its public key as the first signed commit, then this tree.
- The checker reviews against `definition-of-done.md`; Dinis signs off.
