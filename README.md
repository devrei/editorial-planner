# Editorial Planner

A local-first editorial workspace for generating, reviewing, and scheduling
AI-assisted article drafts. The editor remains in control: drafts are editable,
scores are explainable signals, and publishing is never automatic.

## Run locally

Requirements: Node.js and [Ollama](https://ollama.com/).

```sh
npm install
ollama pull gpt-oss:20b
npm run dev
```

Open <http://localhost:5173/>. The homepage is the landing page; use the header
links to open the interactive screens.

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

- **Brand guide** — a three-step writing-profile wizard saved in this browser.
- **Theme** — switch between light and dark from the header; the choice is saved
  in this browser.
- **Settings** — configure local Ollama models and site URL previews.
- **Generate** — choose a topic mix across four categories, up to 50 drafts.
- **Review drafts** — edit article details and body, inspect the SEO preview,
  preview the rendered article, copy formatted content, and print or save it as a PDF from the browser.
  Save changes locally and approve or decline drafts; unsaved edits are protected
  when switching drafts. Compare an English draft with a local TranslateGemma
  translation preview; previews are not saved. Model scores are editorial estimates, not predictions.
- **Schedule** — scan approved drafts in a weekly list with summaries and
  tags, then assign Tuesday/Thursday dates. Dates are saved with each draft.
  The one-minute demo advances scheduled posts locally; it never sends posts
  to a newsletter.

The project includes five bundled demo drafts, not an imported article corpus.
One is an Ollama-generated sample with unverified claims explicitly flagged for
review. Sample scores are illustrative; generated scores are labeled as model
estimates.

## Development checks

```sh
npm run typecheck
npm run lint
npm run build
```

Routes use hash navigation so the static build can be hosted on a project site.

## License

MIT. See [LICENSE](./LICENSE).
