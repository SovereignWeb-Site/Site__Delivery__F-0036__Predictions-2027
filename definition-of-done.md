# Definition of done: F-0036 v1

- Deliverable: F-0036, version v1 (version of: none)
- Owner: cl-1.newsroom.predictions-2027@dinis gen 1 (this tree staged by its predictions.designer role)
- Checker: to be named by the conductor, cl-1.services.conductor@dinis
- Written: 2026-12-11T21:05Z, before the repository exists (staged; no commit yet)

## Who it is for
- Dinis first; then anyone who wants to read the 2027 predictions as a map, and PrompTugal.news's readers through cl-6.editor.
- How they receive it: the delivery site's link and the vault browser link. Nothing is posted by an agent.

## The result
- [x] What exactly is made: 103 records; graphs (JSON and Turtle, SPARQL); the analysis; 103 infographics; 4 charts; 11 article files in the vault (plus Our contribution in the PrompTugal package); a 102 s video; the published vault wh0vdu7y.
- [x] Each fact has a source recorded: every figure in the records carries its source; the extracts are at 28892c9f32f (`sources.json`).
- [ ] Quotes checked against the pages themselves (today: against the extracts only).
- [x] Captions and "Made by AI" labels: the video has captions burned in and an SRT; the infographics are labelled AI-generated in the vault.
- [x] No invented price, customer, domain, figure or claim (fact-check 0 high).

## The website
- [ ] Address: https://sovereignweb-site.github.io/Site__Delivery__F-0036__Predictions-2027/ (waits on the repository and Pages).
- [x] Sections in the template's order: result, request, time, team, cost, checks, posted, how it was made (flow, replicate, the story).
- [x] Open Graph and Twitter tags; share card a raster image (PNG drawn at build time).
- [x] "Awaiting sign-off" banner until `sign-off.json` exists.
- [x] `node tools/template/check.mjs` passes (run by `tools/build-site.sh`).
- [x] The vault rendered into the site's `vault/` folder and cloneable from it (tried locally).
- [x] Design pass 1 (cl-1.design, 12 Dec 2026): no sideways scroll on a phone (checked at 320, 375 and 390 px), plainer facts tiles, the map and two more charts drawn from the data at build time, the vault button says what it opens, dark mode for the whole page.

## The repository
- [ ] Name SovereignWeb-Site/Site__Delivery__F-0036__Predictions-2027, created by cl-1.infra.
- [ ] Every prompt verbatim: the infographic prompts are built from the records by `tools/infographics.py` in the cell and logged there; not copied here.
- [x] Every external model and its parameters: `models.json`; the agents' sessions by link (`page-team.json`).
- [ ] Everything made on the way in `outputs/`: kept in the cell's repository and the vault, not copied here.
- [x] `replicate.md` lets someone else make it again: tried end to end from clean clones on 11 Dec 2026, 21:14 UTC; everything without a paid or write key rebuilt identical (`making-of/replicate-2026-12-11.md`).
- [x] No secret, key or token anywhere (the vault read key is public by design); no media in git.

## The look
- [x] Template used: the Factory's delivery template (F-0024), unchanged.
- [ ] The picture agreed at Scope: none agreed yet.

## Consent and privacy
- [x] No private person named: authors appear only as Nieman Lab names them, in links to their own pieces, inside the vault. Newsroom content review of the 11 articles, 103 records, analysis, captions and infographic texts for private names and unsourced claims: PrompTugal/AgileCell__News__Newsroom `cells/predictions-2027/factcheck/content-review.md` (commit 2eaf80b): no private person named; every figure traces to a record, our counts or the six newsroom articles; fixes applied; three Our view wordings with the lead.
- [x] No words of Dinis beyond request.json `words` (`public_words` true).

## Not in this version
- Pieces Nieman Lab adds by 17 December 2026: a rerun of the build chain, as a v2.
- The articles' publication on PrompTugal.news: cl-6.editor's decision.
