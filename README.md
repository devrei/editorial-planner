# Editorial Planner

Draft and review articles with a local LLM. Write a short style guide,
generate up to 50 drafts with a model running on your computer through Ollama,
then edit, approve, and schedule them. Drafts stay in the browser (IndexedDB);
scheduling is simulated and nothing is published or emailed. A macOS desktop
version can instead work with standalone Markdown files in a folder you choose.

![Review screen showing an editable article draft](./src/assets/planner-review-light.webp)

This is a local editorial workbench for writers who want AI-assisted drafts
without giving up review and final editorial decisions.

## Run locally

Requirements: [Node.js](https://nodejs.org/) 24.15 or later in the 24.x line
(or 26+), npm, and [Ollama](https://ollama.com/). The default models are large:
check their storage and hardware requirements before downloading, or configure
smaller compatible models in Settings.

Start Ollama first (open the Ollama app, or run `ollama serve` if the server is
not already running).

```sh
git clone https://github.com/devrei/editorial-planner.git
cd editorial-planner
npm ci
ollama pull gpt-oss:20b
npm run dev
```

Open <http://localhost:5173/>. The overview, Technology, and FAQ pages describe
the project; **Open the planner** goes to the tool itself (`#/app`), which has
its own sidebar for the workflow steps and Settings.

Drafts and settings are stored in the current browser and are not synced.
Clearing browser site data, changing browsers or devices, or using temporary
browsing may remove access to them. Copy or print important drafts for safekeeping.

For the translation preview, install TranslateGemma separately:

```sh
ollama pull translategemma:27b
```

## macOS desktop version

There is no downloadable installer or published app bundle yet. To run the
desktop app, build it from source on macOS. You need Git, npm, and Node.js
24.15 or later in the 24.x line (or 26+). Ollama is optional for manually
creating and editing articles; generation and translation need Ollama and a
local model.

```sh
git clone https://github.com/devrei/editorial-planner.git
cd editorial-planner
npm ci
npm run desktop
```

To build a standalone local app bundle instead, run:

```sh
npm run desktop:package
```

Find `Editorial Planner.app` inside `release/mac-arm64/` on Apple silicon or
`release/mac/` on Intel. You can move the app to Applications. This bundle is
unsigned and not notarized, so macOS may warn about it or prevent it from
opening. Known advisories affect development and packaging dependencies; run
`npm audit` to review them before building.

On first launch, choose an articles folder; use **Change folder** in the
sidebar to select another. The desktop library starts fresh and does not import browser drafts.
Existing UTF-8 `.md` files directly inside the selected folder appear in Review.
The desktop Markdown editor has no 2,000-character article-body limit. Create
an article from Review without needing Ollama.

Article files contain only the Markdown you write, with no added front matter.
Planner fields (including status and scheduling) are stored as readable Markdown
in a separate `.editorial-planner/` folder beside them. Keep that folder with
your articles if you want to retain planner metadata; renaming an article outside
the app currently breaks its metadata association. Editing the planner title
does not rename the file or change its Markdown heading. Nested directories,
symlinked articles, non-UTF-8 files, and images in the preview are not supported.

The app checks for external article and metadata changes before saving and
refuses ordinary conflicting saves; reload the library to see external changes.
Keep backups: the article and its sidecar are separate files, so saving both is
not a single atomic operation. If a partial save fails, the app reports it.
Brand, model, and site settings remain in the desktop app's local storage.
Scheduling remains a simulation and does not publish. Ollama requests still go
only to the configured local server; unlike the browser, the desktop app does
not require an `OLLAMA_ORIGINS` exception.

## Configure Ollama

Open **Settings** to set the Ollama address and choose separate models for article
generation and translation. Refresh installed model suggestions from Ollama,
or type a model name. The browser does not download model weights; install them
locally with `ollama pull model-name`. Defaults are `gpt-oss:20b` and
`translategemma:27b`.
Saved model settings are validated when loaded; invalid values fall back to
defaults with a prompt to review and save again. Unsaved settings changes warn
before navigating away or closing the page.

If the browser cannot connect, configure Ollama's `OLLAMA_ORIGINS` to allow
`http://localhost:5173`, then restart Ollama. Do not remove any origins you
already need. Requests include your writing guide and selected topic; they go
to the Ollama server on your own computer.

On the **Generate** screen, select **Connect** to verify the configured
generation model before creating drafts.

Generation runs one draft at a time and saves each completed draft to IndexedDB
(or the selected folder in the desktop app),
so you can stop a long batch without losing completed work. Models do not browse
for sources: research notes are items to verify, not citations.

## Preview article URLs and search results

In **Settings**, enter the site's origin (for example, `https://example.com`).
The advanced URL pattern must include `{slug}` and may also use `{category}`;
the default is `/{slug}`. The Review screen uses these settings and each draft's
SEO title and meta description to render a search-result preview. This is a
local preview only: it does not open, verify, or publish the resulting URL.

## Explore

The tool screens (under `#/app`):

- **Brand guide** — a four-step writing-profile wizard saved in this browser.
- **Theme** — switch between light and dark from the header or the planner
  sidebar; the choice is saved in this browser.
- **Interface language** — choose English, Mexican Spanish, Tagalog, Korean,
  Hindi, Mandarin Chinese, Japanese, or Arabic from the header or sidebar. The choice is
  saved in this browser; Arabic uses a right-to-left layout. Translations are
  AI-generated for convenience, so verify important information.
- **Settings** — configure local Ollama models and site URL previews.
  Settings are validated when loaded, and unsaved edits are flagged and
  protected from accidental navigation.
- **Generate** — choose a topic mix across four categories, up to 50 drafts.
- **Review drafts** — edit article details and body, inspect the SEO preview,
  preview the rendered article, copy formatted content, and print or save it as a PDF from the browser.
  Browser article bodies are limited to 2,000 characters; other text inputs and
  local settings enforce field-specific limits.
  Save changes locally and approve or decline drafts; unsaved edits are protected
  when switching drafts. Compare an English draft with a local TranslateGemma
  translation preview; previews are not saved. Model scores are editorial estimates, not predictions.
- **Schedule** — scan approved drafts in a weekly list with summaries and
  tags, then assign Tuesday/Thursday dates. Dates are saved with each draft.
  The one-minute demo advances scheduled posts locally; it never sends posts
  to a newsletter.

The portfolio pages:

- **FAQ** — explains local storage, Ollama requests, editorial score limitations,
  translation previews, and the simulated schedule.
- **Technology** — documents the React, TypeScript, Vite, React Router, Tiptap,
  Dexie, and CSS stack, plus the default Ollama models.

The browser version includes five bundled demo drafts, not an imported article corpus.
One is an Ollama-generated sample with unverified claims explicitly flagged for
review. Sample scores are illustrative; generated scores are labeled as model
estimates.

## Code map

- `src/App.tsx` owns route wiring and the theme and language providers.
- `src/layouts/` holds the two shells: `SiteLayout` for the overview, Technology,
  and FAQ pages, and `WorkspaceLayout` (sidebar) for the tool screens.
- `src/pages/` contains one module per screen, a shared `PageIntro` for
  portfolio pages and `ToolHeader` for tool screens, and a barrel
  export for route components. `src/pages/ReviewPage.tsx` owns draft editing and preview;
  `FAQPage.tsx` and `TechnologyPage.tsx` document app behavior and its stack.
- `src/brand.ts`, `src/ollama.ts`, `src/publishing.ts`, and `src/storage.ts`
  isolate browser settings, model workflows, URL previews, and draft persistence.
- `src/localization.tsx` owns language preferences and the UI translation
  catalog. `src/index.css` defines global styles and theme variables;
  `src/App.css` imports the feature, responsive, theme, and print styles in
  `src/styles/` in cascade order. Preserve that import order when editing them.

## Development checks

```sh
npm run typecheck
npm run lint
npm run test
npm run test:desktop
npm run test:desktop:ui
npm run build
npx playwright install chromium
npm run test:e2e
```

The unit tests cover browser storage migrations, input validation, and mocked
Ollama responses. The Chromium test exercises editing, saving, approval, and
scheduling without a running model. Desktop tests cover Markdown storage and an
Electron smoke test. GitHub Actions also starts Ollama, downloads a small test
model, and checks desktop model discovery and a synthetic chat request. The
Linux CI test disables Electron's sandbox only in the isolated test runner.

To run the real Ollama check locally, start Ollama and install a model first:

```sh
npm run build
OLLAMA_TEST_MODEL=gpt-oss:20b npm run test:desktop:ollama
```

Set `OLLAMA_TEST_MODEL` to any installed model; the test loads it and may use
significant memory. Set `OLLAMA_TEST_URL` to a different local Ollama origin if
needed. The request contains only a synthetic greeting, not article content.
On Linux, use `npx playwright install --with-deps chromium`
if browser system dependencies are missing.

Routes use hash navigation so the static build can be hosted on a project site.
Static metadata and a social image describe the app to link previews; hash
routes do not give each screen a separate server-rendered page for crawlers.

## License

MIT. See [LICENSE](./LICENSE).
