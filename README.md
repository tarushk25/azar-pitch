# Azar — static pitch site

A complete, interactive, static pitch site for **Azar**, a Bahraini venture turning spent coffee grounds and pruned date-palm fronds into wood-free bio-charcoal briquettes for grills and shisha.

The pitch follows the team’s deck: the problem and opportunities, the “The Azar” process, a four-gate staged plan (Validation → Lean Pilot → Commercial → Max-Profit Scale) with budgets, CapEx, OpEx and a simple return model, the supply-chain conversations, safety and compliance, status, the ask, and sources.

The site is plain HTML, CSS and JavaScript at the repository root. It has **no build step, no server, no runtime API calls and no external scripts**. All paths are relative, so the folder works from any static host, including GitHub Pages project pages.

---

## Publish with GitHub Pages

The repository root is the site. Two routes work; pick one.

### Option A — the included workflow (recommended)

`.github/workflows/pages.yml` deploys automatically on every push to `main`.

1. Push this folder to a GitHub repository.
2. In **Settings → Pages**, set **Source** to **GitHub Actions**.
3. Push to `main`, or run the workflow by hand from the **Actions** tab.

The workflow stages only `index.html`, `styles.css`, `app.js`, `data/`, `fonts/` and `.nojekyll` into `_site`, then uploads that folder. Dependencies, tests and tooling are never published. `.nojekyll` tells Pages not to run Jekyll, so files are served exactly as they are.

### Option B — deploy from a branch

1. Push this folder to a repository.
2. In **Settings → Pages**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`.
3. Save.

Either option serves the site at `https://<user>.github.io/<repo>/`. Every path in the site is relative, so the repository name never needs to be configured.

### Files that make up the site

| File | Purpose |
| --- | --- |
| `index.html` | Page shell, metadata, font links, and the mount point for the app. |
| `styles.css` | All styling, responsive rules to 320 px, reduced-motion handling. |
| `app.js` | Loads the JSON files, renders every section, runs the interactive tools. |
| `data/stages.json` | The four stages: timing, description, what each proves, roles, during/post operations, milestone, unlocks. |
| `data/estimate.json` | Stage budgets, CapEx lines and points, OpEx, and the return-model inputs for Stages 1–3. |
| `data/metrics.json` | Status ledger. Values are `null` until measured. |
| `data/sources.json` | Published sources (seven papers and one trade record) plus the team’s deck as a planning source. |
| `data/model.json` | Narrative and data for the other sections: problem figures, process and flow steps, supply chain, safety, status lead, ask. |
| `fonts/Bitcount-Variable.woff2` | Self-hosted heading typeface (Latin subset, variable weight 100–900). |
| `fonts/Bitcount-Variable-ext.woff2` | Latin Extended-A supplement for accented heading characters. |
| `fonts/OFL.txt` | Licence for the heading typeface (Bitcount, SIL OFL 1.1). |
| `README.md` | This file. |
| `.nojekyll` | Disables Jekyll processing on GitHub Pages. |
| `.github/workflows/pages.yml` | Automatic deployment workflow. |

`data/model.json` and `data/estimate.json` extend the original data-file list so that every number and every narrative block shown on the page comes from a JSON file rather than from hard-coded HTML.

---

## Preview locally

The page fetches its JSON files, so give it an HTTP origin:

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

Opening `index.html` straight from disk (`file://`) will not work in browsers that block `fetch` on local files; the page shows a plain-language message with the same advice if that happens.

---

## Typography

- **Headings and titles: Bitcount** (variable, weight 100–900), self-hosted from `fonts/Bitcount-Variable.woff2` with `fonts/Bitcount-Variable-ext.woff2` as a Latin Extended-A supplement. Bitcount is by Petr van Blokland / The Bitcount Project Authors and is licensed under the **SIL Open Font License 1.1** (see `fonts/OFL.txt`). It is a wide pixel-dot display face (about 0.6 em per glyph), so the heading and stat sizes in `styles.css` are set a little smaller than a narrow display face would need.
- **All other text: Syne Mono**, loaded from Google Fonts with a `link` tag (the only external stylesheet the page loads), with a monospace fallback stack.
- **Font history:** the original brief asked for *Samfoka Display* for headings, with *Sankofa Display* (SIL OFL) as the fallback if the file was missing. No verified, properly licensed release of “Samfoka Display” was found, so the site first shipped Sankofa Display. The heading face was then switched to Bitcount by request, and the Sankofa Display files were removed. Nothing in the site, the scripts or the workflow references Sankofa or Samfoka.
- To use a different heading face, add its web font under `fonts/`, replace the two Bitcount `@font-face` blocks in `styles.css`, and change the first family in the `--font-display` stack (and the preload link in `index.html`) to match.
- If the Google Fonts link fails, the page falls back to the local monospace stack. Layout, spacing and contrast were checked with the Syne Mono request blocked.

---

## Editing the data files

Every number and every narrative block on the page comes from a JSON file. After editing, reload the page; no build is required.

### `data/sources.json`

An array of source objects:

```json
{
  "id": "climate_2019",
  "kind": "external",
  "title": "Mitigation of CO2e Emissions from the Municipal Solid Waste Sector in the Kingdom of Bahrain",
  "url": "https://doi.org/10.3390/cli7080100",
  "supportedFigure": "Bahrain’s municipal solid waste stream and the Askar landfill.",
  "accessDate": "2026-12-28"
}
```

- `kind`: `"external"` (published, linked), `"internal"` (the team’s deck, shown as a planning source) or `"allowance"`.
- Numbers are assigned in file order. `external` and `internal` entries get numbered citations `[1]`, `[2]`, …; `allowance` entries are **not** numbered and appear in a separate list labelled “planning allowance, no source”.
- Current numbering: `[1]`–`[7]` are the seven papers from the deck’s bibliography, `[8]` is the World Bank WITS 2024 charcoal-import record, and `[9]` is the team’s pitch deck.
- `accessDate`: ISO date (`YYYY-MM-DD`). External entries show “Accessed 28 December 2026”; the deck shows “Team-supplied 28 December 2026”.

### `data/estimate.json`

- `budgets`: the four stage budgets in the phased scaling plan, in BHD. `{ stageId, low, high, addOn?, note }`. Stage 3 is an add-on.
- `stages`: CapEx, OpEx and the return model per stage.
  - `stage-0` has no model, only `gate`.
  - `stage-1`, `stage-2` and `stage-3` have a `model`: `volumeDefault`, `volumeMin`, `volumeMax`, `volumeStep`, `priceDefault`, `priceMin`, `priceMax`, `priceStep`, `variableCostPerKg`, `fixedMonthly`, `capExLow`, `capExHigh`, `reference`.
  - The monthly net is `volume × price − volume × variableCostPerKg − fixedMonthly`. Net margin is net ÷ revenue. Simple payback is CapEx ÷ monthly net. The sliders on the page recompute all of it live.
- To add a CapEx line, add an object to `capEx.lines` with `label`, `low`, `high` and `note`. Lines with equal low and high show one amount.
- All values are planning estimates from the deck, in BHD. Change them as the plan is re-quoted.

### `data/stages.json`

An array, one object per stage: `id`, `order`, `title`, `timing`, `tagline`, `description`, `proves`, `milestone`, `unlocks`, `unlocksStageId`, `roles[]`, `operations: { during[], post[] }`, `sourceIds`.

- `order` controls sequence; the page sorts by it.
- `roles` feed “Who does what”; `operations.during` and `operations.post` feed “During and after”.
- `proves` appears in the stage page, the stage tabs and the ask’s path list.

### `data/metrics.json`

An array of `{ id, label, unit, value, dateMeasured, note }`. A `value` of `null` renders **“Not yet measured”**. Do not invent values: Stage 0 produces the first real burn reading. When a value is measured, set both `value` and `dateMeasured` (`YYYY-MM-DD`).

### `data/model.json`

- `problem.stats[]`: `prefix`, `value`, `unit`, `text`, `bullets[]`, `sourceIds`. The note under the three figures explains their provenance.
- `process.steps[]` (three phases: pre, during, post) and `process.flowSteps[]` (the five steps drawn in the flow diagram: feedstock, drying, pyrolysis, extrusion, delivery). `process.flowNote` sits under the drawing.
- `supply.coffee[]` (`supplier`, `readiness`, `next`), `supply.findings[]` (key permit and market finding, palm waste supplier, logistics), `supply.note`.
- `safety.statement`, `safety.text`, `safety.layers[]`.
- `status.lead`, `status.text`.
- `ask.nextStageId`, `ask.nextHeadline`, `ask.pathNote`, `ask.sumNote`.

Direct supplier contact details from the deck are **not** in the data files and are not published; only the conversation status is shown.

---

## Honesty rules the page follows

- The site presents the pitch as a **plan under test** that reproduces the team’s deck; it does not claim results. Stage 0 has not been run yet, so the Status ledger shows every metric as **“Not yet measured”**.
- **Stage budgets, CapEx, OpEx and returns are planning estimates** from the deck, in BHD. They are labelled as such wherever they appear and in the sources.
- **Returns are simple monthly planning cases**, not audited results. Payback is simple payback on CapEx before tax and financing. Stage 0 has no payback case and is shown as a gate, not profit.
- **Supplier readiness is conversation status.** No supply agreement is signed. The deck’s direct contacts are held in the working file and are not published. Permits named in the plan (City Centre collection permit, SCE, municipality, EWA, LMRA) are not yet in place.
- **Problem figures are reproduced from the deck** and its bibliography. The World Bank WITS record for 2024 (~10,200 tonnes of wood-charcoal imports) is shown as an independent cross-check for the ~10,100 tonnes figure. The 75% diversion target is stated in the deck and noted as not independently restated on this page.
- No payback period is presented for Stage 0, and the site makes no guarantee of returns.
- The flow drawing and the hero are **schematics**, not build or operating instructions. The safety section states that the design needs qualified engineering sign-off.

---

## Accessibility and checks

- Semantic landmarks and headings; skip link; visible focus on every control; WCAG AA text contrast.
- Four independent tab sets (process flow, stages, stage budgets) support **arrow keys, Home and End**. The flow diagram is also clickable and has a text alternative.
- Sliders are native labelled range inputs with live `output` values; each calculator’s results panel announces changes via a polite live region.
- The supplier table sits in a focusable, horizontally scrollable region on narrow screens; the flow schematic scrolls sideways with all labels kept.
- Respects `prefers-reduced-motion`; smooth scrolling and transitions are disabled for users who ask for less motion.
- Layout checked at 1440 px, 1024 px, 390 px and 320 px. Dynamic updates use fixed-height boxes so the page does not shift when values change.
- All citation and navigation anchors resolve; no duplicate IDs; external links were checked in December 2026. DOI links resolve via doi.org; the World Bank WITS page is a public trade-data page.

---

## Optional: Vite preview in this workspace

This project folder also contains a small Vite/React scaffold used for local verification. It is **not** needed to publish the site.

```bash
npm install        # only if node_modules is absent
npm run dev        # serves the root site at the dev server URL
npm run build      # optional: bundles a single-file dist/index.html
node scripts/sync-static.mjs
```

- `scripts/sync-static.mjs` copies the canonical root `data/` and `fonts/` into `public/` so the Vite preview and build serve the same content. The build bundles the same JSON into `dist/index.html` as a fallback if that file is ever served without its `data/` folder.
- `npm run build` is an optional verification step; it wraps the same root site. The deployment workflow does not run it and publishes the root site directly.
- The root `index.html`, `styles.css`, `app.js`, `data/` and `fonts/` are the single source of truth for edits.
