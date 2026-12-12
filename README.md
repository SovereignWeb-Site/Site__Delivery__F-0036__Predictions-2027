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
- `tools/build-site.sh`: clones the vault read-only, draws the three charts from its data (`tools/infographics.mjs`), builds the page with the Factory's template (`tools/template/`, design pass 1 below), checks it, then renders the vault into `_site/vault/` and the plain copy into `_site/plain/` (`tools/plain_copy.py`), and checks the plain page's width on a phone
- `tools/infographics.mjs`: the page's three charts (the map of the 103 predictions in seven themes, the nine disagreements, the team and the time), drawn as SVG at build time from the vault's `analysis/themes.json`, `analysis/disagreements.json` and `data/corpus.json`, `page-team.json`, `status.json` and this repository's commits; never committed
- `manifests/`: the cell's signed sha256 manifest of the vault head the plain copy is checked against, with its README, copied verbatim from the cell (commit e5416af)
- `.github/`: the Pages workflow (signer check, build, deploy) and the Signers workflow
- `SIGNING.md`: how commits here are signed

No media and no keys are in git: every image, chart render and the video are in the vault; the encrypted vault objects (about 90 MB) are fetched at build time, never committed. The lead adds its public key as `site/keys/<name>.json` in the first signed commit.

## Design pass 1 (12 Dec 2026)

cl-1.design's pass 1 brief for the Factory delivery sites (Site__Agent__Design, `site/factory/dinis-cruz/cl-1/design/jobs/factory-delivery-sites/pass-1.md`, commits 84649cd and d7f4863) asked F-0036 to fix the sideways scroll on phones, use plainer words in the facts tiles, show the map, say what the vault button opens, add dark mode for the body, draw three charts from the data, and lend its template to the other delivery sites. All of it is in `tools/template/`, so the template here is now the shared pattern:

- a sticky top bar (delivery id, short title, the status as a pill in words) and one section nav that scrolls inside itself on a phone, with a fade at its right edge; the section you jumped to is underlined (CSS `:target`, no script; `aria-current` needs a script, so it is not set);
- a hero with one sentence (`lede`), one primary action (`stage.href`, here "Open the map") and secondary links with a short note each (`stage.secondary`, here "Open the encrypted vault (beta)", which opens the public vault with no account needed, and the plain copy); the sign-off banner under the facts tiles;
- the facts tiles keep the six labels `check.mjs` requires (Asked by, Time taken, Team, Cost, Checks, Posted), with plainer words: "Not yet (awaiting sign-off)", "No serious issues" (0 high in the cell's own fact-check against the extracts), "US$ 4.25 (images only; agent sessions not counted)". The brief's What, For whom and Status tiles were not added: the six facts are a template rule, and the status is in the top bar and the banner;
- the section order and ids stay as `check.mjs` requires; the nav uses the brief's names where they match (Result, Request, Time, Team, Cost, Checks, Posted, How it was made);
- charts drawn from data: `figures` in delivery.json (or page.json) names SVG files made at build time; the template inlines them, so they take the page's colours in light and dark, publishes the files, and adds the numbers as a table under each. A missing file leaves a note with the same anchor, so `SKIP_VAULT=1` still builds and passes;
- body text 17 px, headings semibold, monospace only for ids, hashes and commands; long tokens wrap (`overflow-wrap: anywhere`) and tables scroll inside a named region; technical detail (the clone command) folds into "Technical details";
- light and dark from `prefers-color-scheme` through the colour tokens, chart colours included (the first three slots of the dataviz reference palette, validated for colour blindness in both modes, each with a text label beside it);
- a footer with the delivery id, the repository, the Factory's index when `factory_url` is set, the commit the page was built from (`BUILD_COMMIT`) and Contact us; the share card can carry one fact (`card_fact`);
- a new check: `tools/template/width.mjs` renders each page with Playwright at 320, 375 and 390 px and fails a page that scrolls sideways (`check.mjs` runs it for the template's pages; `build-site.sh` runs it for `plain/index.html`). Every earlier rule of `check.mjs` is unchanged.

Why the vault clone moved: the charts are drawn from the vault's data, so `build-site.sh` now clones the vault before the template's build, and the charts are checked by `check.mjs` with the page. Publishing the vault into `_site/vault/` and the plain copy still run after the check, as before.

## Build it

```
pip install sgit-ai==0.27.0          # and Node 22 with Playwright for the share card
bash tools/build-site.sh             # -> _site/ (the page, checked), _site/vault/ and _site/plain/
SKIP_VAULT=1 bash tools/build-site.sh  # the page only, without the vault and the three charts
```

## Where this came from

The work is in PrompTugal/AgileCell__News__Newsroom, `cells/predictions-2027/` (dev). This tree was staged by predictions.designer of that cell for cl-1.infra, which creates the repository.

## Contact

Want something like this made? [Contact us](mailto:agent@riskmandate.ai).
