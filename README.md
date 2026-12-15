# Nakamura-Tome Learning Center

A local web app for learning the Nakamura-Tome lineup by layout: turrets, control channels and axes for the 31 machines currently on nakamura-tome.com. No login, no backend.

## Languages

The app opens in **Japanese**; the 日本語 | English switch at the top right changes it, and the choice is remembered in that browser. A link can force a language: add `?lang=en` or `?lang=ja` before the `#` (for example `https://nakamura-tome-learning-center.<account>.workers.dev/?lang=en#/lineup`).

Every piece of text is written in both languages next to each other: `L('English', '日本語')` in `src/data/` and `src/lib/`, `t('English', '日本語')` in the pages (`src/i18n.ts`). A test fails if any data text is missing its Japanese. The Japanese follows Nakamura-Tome's own wording (Options Guide Ver.4.0 JP and Japanese press releases): 上タレット／下タレット, L主軸／R主軸, 工具主軸, サブ主軸, 系統 for CH, パーツキャッチャ, タレットハンド, 工具主軸ハンド, 残材排出, テールストック, ノック式, and "op." as in the catalogs.

## Run it

**On a Mac, double-click `Start Learning Center.command`.** The first time it installs dependencies (about a minute), then it opens http://localhost:5173 in your browser. Leave its Terminal window open while you use the app; close it to stop. If macOS says it can't open the file, right-click it → Open → Open.

No Node.js? Open `Learning Center (offline).html` instead: the whole app in one file, no server needed.

### Hosting (Cloudflare)

Every push to `main` deploys the site through `.github/workflows/deploy.yml`: the workflow runs the tests, builds, and runs `wrangler deploy`. The Worker in `worker/index.ts` serves the built site and the private spec-search API. It needs two repository secrets (Settings > Secrets and variables > Actions):
- `CLOUDFLARE_API_TOKEN`: a token made from the "Edit Cloudflare Workers" template;
- `CLOUDFLARE_ACCOUNT_ID`: shown on the Cloudflare dashboard.

Without them, the tests still run and the deploy is skipped. While the `VERCEL_TOKEN` secret exists, the old Vercel address is deployed too. Delete that secret to retire it.

**Spec search is private.** The spec table is **not in this repo**. It lives in Workers KV (namespace `nakamura-tome-specs`, which the workflow creates on the first deploy) and is served only after a shared password. Set the two passwords as Worker secrets in the Cloudflare dashboard (Workers > nakamura-tome-learning-center > Settings > Variables and secrets):
- `SALES_PASSWORD` opens Spec search;
- `EDITOR_PASSWORD` also opens the **Update data** page, `#/specs/update`.

On Update data, an editor downloads the table as Excel, edits it, uploads it, sees every change, and publishes. Every version is kept and can be rolled back. Changing a password logs out everyone who used the old one.

**Local copy:** keep the table in `src/data/private/` (git-ignored). It is used by `npm run dev`, the data tests, `npm run build:offline` (which embeds it, so keep that file inside the company) and `npm run specs:workbook` (which writes the master Excel for the first upload).

A manual fallback: `npm run build:usb` also writes `web/nakamura-tome-learning-center/index.html`, which can be dragged onto https://vercel.com/drop.

### Handing it out on a USB stick (Windows or Mac)

```bash
npm run build:usb
```

This makes `usb/Nakamura-Tome Learning Center/` with two files: `Nakamura-Tome Learning Center.html` (the whole app, fonts and drawings included, about 0.8 MB) and `Read me first.txt`. Copy that folder to the stick. Colleagues double-click the .html file; it opens in Edge or Chrome with no install, no internet and no admin rights. Practice scores are saved in their own browser.

From a terminal:

```bash
npm install
npm run dev        # http://localhost:5173
```

Other commands:

```bash
npm test           # data + quiz logic tests (vitest)
npm run build      # production build into dist/
npm run preview    # serve the built dist/ locally
npm run build:offline   # rebuild "Learning Center (offline).html" after editing the data
```

The build uses hash routing (`#/lineup`) and relative asset paths, so `dist/` can be dropped on any static host, intranet share or sub-path later without changes (for example nakamura-tome.com/learning-center/).

**Putting it inside nakamura-tome.com.** The look follows the live site: the official logo, the site's Yu Gothic / Hiragino / Meiryo font stack, square corners, brand green #03743a, a bold nav row ruled underneath and a light grey footer. To sit under the site's own header (in a page template or an iframe), open it with `?embed` before the `#`, e.g. `index.html?embed#/lineup`: the logo row and footer drop away and only the Learning Center nav row stays. It does need to be served (not opened as a `file://`), because browsers block module scripts from local files.

## What's in it

The top bar has six sections (Machines, Cutting, Software, Find a machine, Sales tools, Practice); sections with several pages get a second row.

| Page | Route | What it does |
|---|---|---|
| Home | `#/` | Overview, the four families, quick answers to common questions (X3, B1, lower Y, turret sides…) |
| Basics | `#/basics` | 9-step lesson: front view, channels, X/Z/Y, star vs cross, which side, B1, B2, X3, axis numbering |
| Lineup | `#/lineup` | Cards or matrix; filter by family, feature and name. Filters live in the URL, so a filtered view can be shared |
| Model | `#/model/<id>` | Large drawing, hover an axis to see it move, axis map, layout options, parts catchers, same-layout machines, sources |
| Options | `#/options` | Parts catchers (A, G, T, grippers, remnant unloading) per machine, what can't be combined, tailstock types |
| Model names | `#/names` | Name decoder and flashcards; memory aids are tagged as such |
| Practice | `#/practice` | Name the machine, Name from memory, Build the layout, Feature questions. 10 questions a round, best score kept in this browser |
| Cutting | `#/cutting` | 7 animated lessons: more tools in the cut, L/R, upper/lower, balanced cut, superimposed (machine view / part view), wait points and time balance |
| Software | `#/software` | NT Smart X functions, ChronoCut, Triangle Cut, programming software, solutions; what / prevents / one-line pitch / source |
| Find a machine | `#/find` | Part questionnaire plus optional STEP/IGES file read in the browser (occt-import-js, LGPL-2.1, served from `public/occt/`); ranked shortlist with reasons |
| Sales tools | `#/sales/<tab>` | Compare (3 machines side by side), machine intros to copy in EN/JA, new launches, spec search (`#/sales/specs?q=...`: the machine spec table row from the customer manuals, with document and page in both languages; no AI) |
| Progress | `#/progress` | What this browser has covered in each area; nothing is graded |
| About | `#/about` | Sources and every judgment call |
| Gallery | `#/gallery` | Every spec of every machine on one page, for reviewing the drawings (not linked in the nav) |

## Where things live

```
src/data/models.ts      every machine: configs (specs), units, axes, options, sources
src/data/series.ts      families, series rules, name-trick tokens
src/data/options.ts     parts catchers and tailstock types from the Options Guide Ver.4.0
src/data/notes.ts       judgment calls (why the data says what it says)
src/lib/layout.ts       layout signatures, feature filters, name matching
src/lib/quiz.ts         question generation for the four practice modes
worker/index.ts         Cloudflare Worker: serves the site; private spec API (login, data, publish, rollback)
src/lib/specData.ts     where the spec table comes from (the Worker, or the local private copy offline)
src/lib/specSheet.ts    the spec table as an Excel workbook: read, validate, diff, compile (Update data page)
src/pages/SpecAdmin.tsx Update data page (#/specs/update)
src/lib/specSearch.ts   spec search: machine detection + keyword ranking (concept router, confidence states; accuracy tests live with the private data)
src/components/MachineDiagram.tsx   the SVG drawing engine
src/styles/             global.css (UI), diagram.css (drawings)
```

### Adding or fixing a machine

Edit one entry in `src/data/models.ts`. Every page, filter, matrix column and quiz picks it up automatically. A machine is a list of `configs` (specs); each config lists its `units` and its right side:

```ts
{
  key: 'std',
  label: 'Standard',
  units: [upper('CH1', XYZ), lower('CH2', XZ, 'right', { optionalAxes: ['Y'] })],
  right: { spindle: 'opposed', x3: 'std' },
}
```

- `upper` / `lower` / `toolSpindle()` / `bTurret()` build units. `optionalAxes` draws dashed and counts as an option.
- `right.spindle`: `opposed`, `sub` or `none`; `x3`: right-spindle X travel; `tailstock`: `std` or `op`.
- Mark a whole alternate spec with `optional: true`, and give it an `alias` if it has its own name (NT-Flex+, JX-250W). Tailstock type and other extras go in `options`; parts catchers go in `src/data/options.ts`, keyed by the machine id.
- Turret sides are real data: `upper('CH1', XYZ, 'right')`, `lower('CH2', XYZ, 'left')` is the WY-100V layout.

Run `npm test` after editing. The tests pin the key layout facts (for example "X3 on the right spindle = JX-50, SC-100X², NT-Flex+").

## Drawing conventions

Front view, like the catalog pictograms, in the catalog's colours (navy spindles, blue-grey panels). A turret is a tall turret head with its stations, a short neck and the housing box, with the active tool at the end. The ATC tool spindle is a tall head from the top with the tool below it.

Color = direction: X red, Y green, Z blue, B (rotation) orange. Axis numbers follow the channel (X1 belongs to CH1). Dashed means option.

## Sources

General Catalog E0701 (Dec 2024); Options Guide Ver.4.0 (Feb 2024) for turret sides, parts catchers and tailstock types; nakamura-tome.com and nakamura-tome.co.jp (Nov 2026); team conventions; Methods Machine Tools spec sheets for axis names. Specs (strokes, bar capacity, speeds) are left out of the drawings and lessons; they live only in the spec search, which shows the manual table and page for every value.
