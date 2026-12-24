# Nakamura-Tome Learning Center

A web app for learning the Nakamura-Tome lineup by layout: turrets, control channels and axes for the 31 machines currently on nakamura-tome.com. No login for readers. Staff add new machines on a password-protected Edit machines page (below), with no code.

## Languages

The app opens in **Japanese**; the 日本語 | English switch at the top right changes it, and the choice is remembered in that browser. A link can force a language: add `?lang=en` or `?lang=ja` before the `#` (for example `https://nakamura-tome-learning-center.sopumibusiness.workers.dev/?lang=en#/lineup`).

Every piece of text is written in both languages next to each other: `L('English', '日本語')` in `src/data/` and `src/lib/`, `t('English', '日本語')` in the pages (`src/i18n.ts`). A test fails if any data text is missing its Japanese. The Japanese follows Nakamura-Tome's own wording (Options Guide Ver.4.0 JP and Japanese press releases): 上タレット／下タレット, L主軸／R主軸, 工具主軸, サブ主軸, 系統 for CH, パーツキャッチャ, タレットハンド, 工具主軸ハンド, 残材排出, テールストック, ノック式, and "op." as in the catalogs.

## Run it

**On a Mac, double-click `Start Learning Center.command`.** The first time it installs dependencies (about a minute), then it opens http://localhost:5173 in your browser. Leave its Terminal window open while you use the app; close it to stop. If macOS says it can't open the file, right-click it → Open → Open.

No Node.js? Open `Learning Center (offline).html` instead: the whole app in one file, no server needed.

### Hosting (Cloudflare)

Every push to `main` deploys the site to Cloudflare through `.github/workflows/deploy.yml`. The workflow runs the tests, builds the site and its one-file offline copy (`npm run build:site`), finds or creates the KV namespace `nakamura-tome-learning-center-machines`, runs `wrangler deploy` and sets the editor password. The site's files are served as static assets; a small Worker (`worker/index.ts`) answers `/api/*` (machines added on the Edit machines page, sign-in, history) and `/download/offline`. The address is https://nakamura-tome-learning-center.sopumibusiness.workers.dev.

Repository secrets, added under Settings > Secrets and variables > Actions:
- `CLOUDFLARE_API_TOKEN`: a token made from the "Edit Cloudflare Workers" template (it includes Workers KV);
- `CLOUDFLARE_ACCOUNT_ID`;
- `EDITOR_PASSWORD`: the password for the Edit machines page.

Without the first two, the tests still run and the deploy is skipped. Without `EDITOR_PASSWORD`, the site deploys and the Edit machines page stays locked. To redeploy without a code change, open Actions > Deploy > Run workflow.

To try the Worker locally: put `EDITOR_PASSWORD=...` in a `.dev.vars` file (git-ignored), run `npm run build:site`, then `npx wrangler dev --local`. The Worker's tests (`worker/index.test.ts`) run with `npm test`, on an in-memory KV.

A manual fallback: `npm run build:usb` also writes `web/nakamura-tome-learning-center/index.html`, which can be opened directly from a shared folder or USB stick.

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

## Adding new machines (staff, no code)

When a new machine comes out, add it on the site itself: footer > **Edit machines (staff)**, or `#/edit`. Sign in with the editor password.

1. **+ Add a machine.** Start from a copy of a similar machine, or let Claude or Copilot fill in the form: copy the prompt (Japanese or English), paste it into the AI chat with the catalog page or PDF, then paste the AI's answer back and press *Fill in the form*. Or start blank.
2. **Check it.** The drawing on the right follows the form. Compare it with the catalog drawing: front view, left = L spindle side. Fix anything the AI guessed.
3. **Publish.** Enter your name and what changed. Everyone sees it within about a minute, on every page: lineup, model page, filters, matrix, practice questions.

The same page edits, hides or deletes machines. **History** keeps the last 30 versions; *Roll back to this* undoes a mistake. **Download offline copy** gives a one-file copy of the site with the added machines in it.

The page checks every machine before it can be published (both languages filled in, axes that make sense, at least one source), and the server checks again. Added machines are saved on the server (Cloudflare Workers KV), not in this repo, so a code change or redeploy never removes them.

**The editor password** is the GitHub secret `EDITOR_PASSWORD` (Settings > Secrets and variables > Actions). To change it, update the secret, then open Actions > Deploy > Run workflow. Changing it signs everyone out of the editor.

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
| Sales tools | `#/sales/<tab>` | Compare (3 machines side by side), machine intros to copy in EN/JA, new launches |
| Progress | `#/progress` | What this browser has covered in each area; nothing is graded |
| About | `#/about` | Sources and every judgment call |
| Gallery | `#/gallery` | Every spec of every machine on one page, for reviewing the drawings (not linked in the nav) |
| Edit machines | `#/edit` | Staff only, behind the editor password: add, edit, hide machines; history and roll back; offline download (footer link) |

## Where things live

```
src/data/models.ts      every machine: configs (specs), units, axes, options, sources
src/data/series.ts      families, series rules, name-trick tokens
src/data/options.ts     parts catchers and tailstock types from the Options Guide Ver.4.0
src/data/notes.ts       judgment calls (why the data says what it says)
src/lib/layout.ts       layout signatures, feature filters, name matching
src/lib/quiz.ts         question generation for the four practice modes
src/components/MachineDiagram.tsx   the SVG drawing engine
src/styles/             global.css (UI), diagram.css (drawings), edit.css (Edit machines page)
src/lib/machineCheck.ts checks for a machine added on the Edit machines page (used by the page and the Worker)
src/lib/live.ts         merges machines added on the Edit machines page into the data before the app starts
src/pages/Edit.tsx      the Edit machines page; its form and AI import are in src/pages/edit/
worker/index.ts         the Cloudflare Worker: saved machines, sign-in, history, offline download
```

### Adding or fixing a machine

For most new machines, use the Edit machines page (see the top of this file); no code needed. To put a machine into the code instead, edit one entry in `src/data/models.ts`. Every page, filter, matrix column and quiz picks it up automatically. A machine is a list of `configs` (specs); each config lists its `units` and its right side:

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

General Catalog E0701 (Dec 2024); Options Guide Ver.4.0 (Feb 2024) for turret sides, parts catchers and tailstock types; nakamura-tome.com and nakamura-tome.co.jp (Nov 2026); team conventions; Methods Machine Tools spec sheets for axis names. Specs (strokes, bar capacity, speeds) are deliberately left out.
