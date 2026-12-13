# Editorial Planner

Draft and review articles with a local LLM. Write a short style guide,
generate up to 50 drafts with a model running on your computer through Ollama,
then edit, approve, and schedule them. Drafts stay in the browser (IndexedDB);
nothing is published or sent anywhere.

## Run locally

Requirements: Node.js and [Ollama](https://ollama.com/).

```sh
npm install
ollama pull gpt-oss:20b
npm run dev
```

Open <http://localhost:5173/>. The overview, Technology, and FAQ pages describe
the project; **Open the planner** goes to the tool itself (`#/app`), which has
its own sidebar for the workflow steps and Settings.

The public pages include search and social-sharing metadata, a branded favicon,
and an app-share control. The share control uses the browser share sheet when
available and otherwise copies the site URL. Hash-routed workspace screens are
marked `noindex`; the portfolio overview, Technology, and FAQ pages are indexable.

For the translation preview, install TranslateGemma separately:

```sh
ollama pull translategemma:27b
```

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

Generation runs one draft at a time and saves each completed draft to IndexedDB,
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

- **Brand guide** — a three-step writing-profile wizard saved in this browser.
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
  Article bodies are limited to 2,000 characters; other text inputs and local
  settings enforce field-specific limits.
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

The project includes five bundled demo drafts, not an imported article corpus.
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
  catalog; `src/App.css` has section comments for screen, responsive, theme,
  and print styles.

## Development checks

```sh
npm run typecheck
npm run lint
npm run build
```

Routes use hash navigation so the static build can be hosted on a project site.

## License

MIT. See [LICENSE](./LICENSE).
