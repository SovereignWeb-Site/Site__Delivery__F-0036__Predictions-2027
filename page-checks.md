From the cell's own record (PrompTugal/AgileCell__News__Newsroom `cells/predictions-2027/`); none was added for this page.

- **Fact-check: 0 high issues** against the lead's extracts and digest (`factcheck/report.md`: 103 records, 103 extracts at 28892c9f32f, 103 listed on the collection page; medium 27, low 63, info 119). The medium issues are noted for the lead: figures whose source the page does not link, author bios over 20 words, one banned word in a paraphrase.
- **Quotes not yet checked against the pages.** No page was fetched from the cell's session, so every quote is "as extracted" until someone reads the page itself.
- **Records**: `tools/validate_records.py` (schema, quote length, sources on every figure, house style) and the graphs against their schema and vocabulary (`tools/build_graphs.py`).
- **Infographics**: AI-generated from the record alone, checked by eye in batches for garbled text, figures not in the record, and anything like Nieman Lab branding; failed ones regenerated. The record is the source of truth for every figure.
- **Video**: captions checked for length, dashes and the banned words by `tools/make_video.py`; re-rendered after the lead's review (5dd5036).
- **This page**: built with the Factory's delivery template (F-0024) and `tools/template/check.mjs` passes. The local clone of the vault from the built site was tried on 11 Dec 2026.
- **Design pass 1 (12 Dec 2026)**: the page and `plain/index.html` do not scroll sideways at 320, 375 and 390 px (`tools/template/width.mjs`, run by the build); screenshots at 1280 px light and dark and at 375 px were looked at. The three charts are drawn at build time from the vault's analysis files, and their numbers are listed in a table under each.
- **Design pass 2 (12 Dec 2026)**: axe-core 4.10.2 finds no violations on the built page at 390 px (light and dark) and 1366 px, with every fold closed and open; the page is about 13,800 px tall on a 390 px phone (19,113 before).

Not done yet: the checker's review against `definition-of-done.md`, the quotes against the pages, and Dinis's sign-off.
