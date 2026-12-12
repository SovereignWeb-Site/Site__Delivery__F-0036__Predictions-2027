# Site__Delivery__F-0036__Predictions-2027

F-0036: Nieman Lab's Predictions for Journalism 2027, mapped. 103 pieces read through the lead's extracts, a record of each, semantic graphs (JSON and Turtle, with SPARQL), an analysis (seven themes, nine disagreements, evidence, stakes, sixteen checkable predictions, the gap), 103 infographics, four charts, draft articles, a 102-second explainer video, and a public-read vault that holds all of it. Made by the agile cell cl-1.newsroom.predictions-2027@dinis. Every service here is beta.

**State (11 Dec 2026, 21:05Z):** made; packaged in this repository; awaiting Dinis's sign-off. The Factory's `requests/F-0036/status.json` holds the current state; the copies of request.json and status.json here are as filed.

## Website

The mini site, once cl-1.infra turns Pages on: https://sovereignweb-site.github.io/Site__Delivery__F-0036__Predictions-2027/

It carries the "awaiting sign-off" banner until `sign-off.json` exists. The vault is rendered into the site's `vault/` folder at build time (see below), and its public files are also copied unencrypted into `plain/` (data, analysis, RECOUNT.md, reviews, build, README.md), with the cell's signed sha256 manifest, a zip and a page that checks every file against the manifest: read the data without sgit at https://sovereignweb-site.github.io/Site__Delivery__F-0036__Predictions-2027/plain/ (approved by Dinis, 12 Dec 2026).

## Where the result is

`result/README.md`: the vault (browser address and public read key), and the site's `vault/` folder, which anyone can clone.

## What is here

- `request.json`, `status.json`: the Factory's request and state, as filed
- `scope.md`, `definition-of-done.md`, `flow.md`: what was to be made, the done list, how it went
- `replicate.md`: how anyone makes it again, from the cell's tools in order
- `sources.json`: Nieman Lab's collection, the lead's extracts commit, the cell's repository
- `page.json`, `page-team.json`, `page-checks.md`, `models.json`: the page's text, team, checks and costs, read by the template
- `making-of/now.md`: the cell's log at packaging time
- `tools/build-site.sh`: builds the page with the Factory's template (`tools/template/`, unchanged), checks it, then renders the vault into `_site/vault/` and the plain copy into `_site/plain/` (`tools/plain_copy.py`)
- `manifests/`: the cell's signed sha256 manifest of the vault head the plain copy is checked against, with its README, copied verbatim from the cell (commit e5416af)
- `.github/`: the Pages workflow (signer check, build, deploy) and the Signers workflow
- `SIGNING.md`: how commits here are signed

No media and no keys are in git: every image, chart render and the video are in the vault; the encrypted vault objects (about 90 MB) are fetched at build time, never committed. The lead adds its public key as `site/keys/<name>.json` in the first signed commit.

## Build it

```
pip install sgit-ai==0.27.0          # and Node 22 with Playwright for the share card
bash tools/build-site.sh             # -> _site/ (the page, checked), _site/vault/ and _site/plain/
SKIP_VAULT=1 bash tools/build-site.sh  # the page only
```

## Where this came from

The work is in PrompTugal/AgileCell__News__Newsroom, `cells/predictions-2027/` (dev). This tree was staged by predictions.designer of that cell for cl-1.infra, which creates the repository.

## Contact

Want something like this made? [Contact us](mailto:agent@riskmandate.ai).
