# Smart Blood

> AI-powered blood test tracking with extraction, trends, and conversational analysis.

- **Live demo:** _[Vercel URL — pending deploy]_
- **Repo:** _[GitHub URL — pending push]_

Smart Blood is a single-user front-end MVP for a longevity product. Users upload blood-test results (PDF, image, or CSV), Google Gemini 2.5 Flash extracts the biomarkers, the user reviews and corrects the values inline, watches them trend over time, and asks an AI assistant questions grounded in their own history. Everything is stored locally in the browser — no backend, no auth.

Built as a test assignment for **Genesis Technology Partners**.

---

## Quick start

```bash
git clone <repo>
cd smart-blood
npm install
cp .env.example .env.local            # then add your GEMINI_API_KEY
npm run dev                            # http://localhost:3000
```

Get a free Gemini API key at <https://aistudio.google.com/apikey>. The free tier is sufficient for normal use (15 req/min, 1,500 req/day).

### Scripts

| Command            | Purpose                                |
|--------------------|----------------------------------------|
| `npm run dev`      | Start the Next.js dev server           |
| `npm run build`    | Production build                       |
| `npm run typecheck`| `tsc --noEmit`                         |
| `npm test`         | Run the Vitest suite                   |
| `npm run test:watch` | Vitest in watch mode                 |

---

## Features

The five core requirements from the assignment, with implementation notes:

1. **Upload lab results** — PDF, PNG, JPG, JPEG, WEBP, HEIC, HEIF, CSV. Server-side validation with size/type guardrails. PDF and images are sent as `inlineData` to Gemini Flash's vision model; CSV is parsed natively in-process to save tokens.
2. **Extract and review biomarkers** — AI-extracted values come back with per-field confidence. Every cell is editable inline, status (normal / high / low / unknown) is recomputed against the reference range as you type, and a manual "add biomarker" row supports cases where extraction missed something or the document is non-standard.
3. **Persistent history** — IndexedDB via Dexie, accessed only through a repository abstraction. Cascade-delete on test removal. Sortable list with status breakdown per test.
4. **Trend visualization** — Recharts small-multiples (one chart per biomarker), reference range bands as `<ReferenceArea>`, status-coloured data points, auto-seeded selection prioritizing out-of-range biomarkers, search/filter sidebar.
5. **AI chat with context** — Full test history is built into the system prompt as the model's grounding source. Streaming responses for perceived performance. Anti-hallucination guards in the prompt. Persistent disclaimer banner. Conversation history persisted to IndexedDB and replayed on page reload.

---

## Architecture overview

```
┌─────────────────────────────────────────────────────────────┐
│  Browser                                                    │
│  ┌──────────────────┐         ┌─────────────────────────┐   │
│  │  React + Zustand │ ←─────→ │  Dexie  →  IndexedDB    │   │
│  │  (UI + state)    │         │  (tests, biomarkers,    │   │
│  └────────┬─────────┘         │   chat messages)        │   │
│           │                    └─────────────────────────┘   │
│           │ fetch                                            │
└───────────┼──────────────────────────────────────────────────┘
            │
            ↓
┌─────────────────────────────────────────────────────────────┐
│  Next.js API routes (server, on Vercel)                     │
│  /api/extract   /api/chat                                   │
│  ────────────   ────────                                    │
│  multipart →    JSON in,                                    │
│  Gemini call    streaming                                   │
│                 text out                                    │
└───────────┬──────────────────────────────────────────────────┘
            │
            ↓
┌─────────────────────────────────────────────────────────────┐
│  Google Gemini 2.5 Flash                                    │
│  (key lives only in server env, never in client bundle)     │
└─────────────────────────────────────────────────────────────┘
```

### Folder layout

```
src/
├─ app/                  Next.js App Router pages and /api routes
├─ features/
│  ├─ upload/            File dropzone, validation, /api/extract caller
│  ├─ review/            Biomarker table, inline editing, draft row
│  ├─ history/           Past tests list, breakdown stats, sort
│  ├─ trends/            Recharts time-series + biomarker selector
│  └─ chat/              Streaming chat UI, system prompt, retry logic
├─ shared/
│  ├─ ui/                shadcn primitives + app-wide custom components
│  ├─ lib/               Pure utilities (cn, biomarker-status, …)
│  ├─ storage/           Dexie schema + repository abstractions
│  ├─ store/             Zustand stores (UI prefs, history sort, trends selection, chat session)
│  ├─ schemas/           zod schemas for runtime validation at boundaries
│  ├─ types/             Shared TS types (Biomarker, BloodTest, ChatMessage)
│  └─ hooks/             Cross-cutting hooks
└─ tests/                Vitest test files (logic + a component test)
```

Each `features/<name>/` is self-contained: components, hooks, and lib helpers live next to each other. Cross-feature concerns (storage, design tokens, UI primitives) live in `shared/`.

---

## Tech choices, with reasoning

Each pick is recorded with what + why + the trade-off considered.

- **Next.js 16 (App Router)** — co-locates the AI server routes with the React app, which is what we need to keep the Gemini key out of the client bundle. App Router's nested layouts also make the per-page header treatment ergonomic. Trade-off: the framework moves fast; some patterns from training data are stale, so I leaned on Context7 for current docs.
- **TypeScript strict mode** — every shared type (`Biomarker`, `BloodTest`, …) is a single source of truth. Strict mode caught several real bugs during integration (e.g., `useLiveQuery` returning `undefined` during initial load _and_ when the row is missing — two distinct cases that needed handling).
- **Dexie.js over raw IndexedDB** — Dexie's promise-based API and React hook (`useLiveQuery`) make reactive queries trivial. Raw IndexedDB would have required significantly more boilerplate for negligible win.
- **Repository pattern over direct Dexie access** — components import `bloodTestRepository`, never `db` directly. This is the single seam where storage could be swapped (server, Postgres, …). Trade-off: a thin layer of indirection, but the clarity is worth it and migration becomes mechanical.
- **Gemini 2.5 Flash as the single AI provider** — same model handles vision (extraction) and chat. Cost-efficient, one API key, one set of error handling. Trade-off: vendor lock-in for the demo, but the call sites are isolated (`gemini-extractor.ts`, `/api/chat/route.ts`) — swappable by interface.
- **Recharts** — first-class TypeScript types, customizable renderers (`<ReferenceArea>`, custom dots, custom tooltips). Trade-off: bundle weight is non-trivial; for a one-page chart this is fine, for a chart-heavy product I'd reconsider.
- **Zustand for UI state** — minimal API, tiny bundle, no provider tree. Used only for cross-component UI preferences (history sort, trends selection, chat session). Server state lives in Dexie via `useLiveQuery`.
- **shadcn/ui + Tailwind v4** — copy-paste primitives so I own the source. Tailwind v4's `@theme inline` block lets the design tokens (status colors, type scale) generate utility classes automatically (`bg-status-high`, `text-status-low-bg`, `text-h1`).
- **zod** — runtime validation at every boundary the type system can't see: API request bodies, Gemini's JSON output, CSV parser output. The zod schemas double as the source of truth for derived TS types.
- **Editorial design system** (Fraunces serif + Geist sans/mono, warm off-white surfaces, muted gold accent) — chosen to feel like a considered medical product rather than a generic SaaS dashboard. Variable Fraunces axes (`opsz`, `SOFT`, `WONK`) tune optical sizing per element.

---

## Design decisions

These are choices that aren't visible in the code surface but matter for the product.

- **Feature-based folders, not layer-based** — finding everything related to chat means looking in one place (`features/chat/`), not in five (`components/chat`, `hooks/chat`, `types/chat`, …). Scales better with feature count than file count.
- **Repository pattern abstracting storage** — see above. The reward shows up the moment "should we add multi-user / real backend?" comes up.
- **CSV bypasses Gemini extraction** — structured data doesn't need a vision model. Parsed in-process, saving tokens, latency, and quota. Same final shape (`ExtractionResponse`) so downstream code doesn't care.
- **Server-side AI calls only** — the Gemini key lives in `process.env.GEMINI_API_KEY`, accessed only inside `/api/extract` and `/api/chat` route handlers. It cannot end up in the client bundle. Both routes guard for the missing-key case and return a structured 503.
- **Small-multiples for trends** — when comparing a value to its own reference range, a normalized "everything on one chart" view loses the per-biomarker context that matters clinically. Each chart shows _that_ biomarker's reference band, _that_ biomarker's units, _that_ biomarker's history.
- **Confidence flags on biomarkers** — AI extraction is imperfect. Medium/low-confidence values get a visible warning until the user verifies them. Once edited, `userVerified=true` clears the warning. High-confidence values get no badge to keep the table clean.
- **Honest unknowns** — if the document doesn't include a reference range, status is `'unknown'` (not "normal" or a fabricated default). Better to admit ignorance than guess wrong about something medical.
- **Biomarker name normalization** — extracted biomarker names are NFC-normalized at the boundary so cross-document trend grouping (`name + unit`) works even when one upload has `µ` (U+00B5) and the next has `μ` (U+03BC).
- **Anti-hallucination structure in chat** — the user's biomarker history is wrapped in `<data>...</data>` tags inside the system prompt, with explicit instructions that this is the only ground-truth source. The model is told to refuse rather than guess.
- **No auth, single user** — explicit MVP scope per the assignment. The repository pattern means adding a `userId` dimension later is mechanical.
- **Retry with exponential backoff on transient AI errors** — chat fetches retry on 503/429 with a `[1000, 3000]` ms backoff, surfacing a "Service is busy, retrying…" indicator. The user's question isn't lost.
- **Inset focus rings** — outset focus shadows can spill across cell boundaries in `table-fixed` layouts and read as a sub-pixel layout shift. The `.editable-input:focus` rule uses `box-shadow: inset` so the ring stays inside the input's layout box.
- **Streaming chat responses** — first token arrives in ~600 ms instead of ~3-5 s for the full response. Compounds on every interaction.

---

## AI Usage Note

> The assignment brief states: _"We are not evaluating prompt engineering skill — we are evaluating judgment and ownership."_ This section is my honest accounting of where AI helped and what I owned.

### Where AI helped me most

I used **Claude Code** as the primary coding agent in agentic mode. This matches my normal workflow at **Oculus Freight** (logistics startup) where I work as a Frontend Developer using Claude Code daily for production work — including AI integrations (Gemini for BOL document recognition, conceptually similar to this project's extraction flow).

For this assignment, AI handled:

- **Boilerplate scaffolding** — Next.js init, dependency wiring, shadcn primitive installation, base layouts, basic CRUD repository methods, Vitest config.
- **Library API exploration** — via Context7 MCP for current docs, especially Recharts API quirks, Tailwind v4 syntax, `@google/generative-ai` SDK patterns. Cuts down on stale-training-data wrong turns.
- **Implementation of well-specified features** — once the architecture and acceptance criteria for a feature were decided, AI was good at producing the components consistently within the established patterns.
- **Test scaffolding** — for non-trivial pure logic (status computation, CSV parsing, context trimming, biomarker grouping).

### What I owned and verified manually

**Architectural decisions:**

- Stack selection with reasoning per piece (Next.js, Dexie, Recharts, Zustand, Gemini Flash).
- Feature-based folder organization.
- Repository pattern abstracting storage.
- AI provider strategy (single provider, server-side only).
- Token strategy for chat context (trim to 10 most recent tests).

**Prompt engineering for both AI integrations:**

- _Extraction prompt_ — canonical biomarker name normalization, confidence thresholds, anti-hallucination rules, unit normalization, reference-range fallback rules. Iterated on real lab PDFs (English + Russian + iPhone HEIC photos).
- _Chat system prompt_ — `<data>` tag structure, anti-hallucination ("if it's not in `<data>`, you don't know it"), medical-disclaimer constant (tested), boundary rules for refusing diagnostic language.

**Medical safety logic:**

- "Honest unknowns" pattern (status='unknown' if ranges not in document).
- Confidence indicators surfaced only for medium/low.
- Persistent disclaimer banner + per-response disclaimer enforced in the prompt.

**UX decisions:**

- Editorial Premium aesthetic (warm off-white, Fraunces serif, muted gold accent).
- Inline editing instead of modals for biomarker fields.
- Inline delete confirmation (`Sure? Yes / Cancel`) instead of modal dialogs.
- Small-multiples for trends instead of normalized comparison.
- Auto-seeded chart selection prioritizing out-of-range biomarkers.
- Suggested chip questions on chat empty state.

**Edge cases handled:**

- Gemini returns empty array → "Add manually" fallback path on the upload page.
- Gemini returns malformed JSON → zod rejection + user-facing retry button.
- File too large / wrong type → 413 / 415 with clear messages, never silent.
- Reference range partially extracted (only min, only max) → display as `≥ N` / `≤ N`.
- Chat without uploaded tests → empty state with CTA, input disabled.
- Chat 503/429 → exponential backoff retry preserving the user's question.
- Long biomarker names → truncate with ellipsis + native `title` tooltip.
- Non-ASCII unit symbols (`10³/µL`, `mmol/L`) → NFC normalization at extraction boundary.

### Limitations and trade-offs I'm aware of

- **Single user, no auth** — explicit scope. The repository pattern makes adding a `userId` dimension trivial.
- **Full context on every chat message** — the entire trimmed history is rebuilt and sent each turn. Works at MVP scale (~10 K tokens vs Gemini's 1 M context window). At real scale, this needs an embedding-based retrieval step.
- **Reference ranges from document only** — no external clinical-database fallback. If the lab didn't print a range, status is honestly `'unknown'`.
- **Original uploaded file not stored** — only metadata. Privacy + storage trade-off. A more polished product would offer "show original" alongside the extracted view.
- **Designed desktop-first** — responsive but not mobile-optimized. The biomarker table specifically is best on a wider viewport.
- **No undo on delete** — currently inline confirmation. A toast pattern (`Deleted. Undo (5s)`) would be more forgiving.

### Mistakes I encountered and corrected

- _Initial display font (Instrument Serif) was too condensed for body text_ → switched to Fraunces with the `opsz` axis for proper optical sizing per element.
- _Min/max inline edit caused column expansion on focus_ → fixed via `flex` wrapper with `min-width: 0` on each input (browsers' intrinsic min-width on `type="number"` is non-zero). Commented inline since this is a common gotcha.
- _Outset focus rings caused sub-pixel shift in `table-fixed` cells_ → switched to inset shadows via `box-shadow: inset`.
- _Add-biomarker initially used a floating form below the table_ → refactored to live as a real `<tr>` inside the same table, sharing the `<colgroup>` so columns stay aligned.
- _Biomarker name normalization initially stripped Unicode unit symbols_ → added explicit NFC normalization at the extraction boundary (`name.normalize("NFC")`).
- _Draft-row commit-on-click-outside missed cases where focus moved to a non-focusable target (page padding)_ → added handling for `relatedTarget === null` on row blur.

### What I'd add with more time

- Undoable delete via toast (preserve test for 5 s before hard delete).
- "Show original" PDF/image rendering alongside the extracted data, so the user can cross-check without leaving the page.
- Multi-user with auth + real backend (the obvious next step).
- Doctor-share read-only links (signed URLs to a per-test view).
- Smart range fallbacks from a clinical-reference database when the document doesn't include them.
- Lab-format adapters (LabCorp / Quest specialized prompts trained on their layout quirks).
- Better unit conversion (mg/dL ↔ mmol/L) for cross-test comparison.
- Embedding-based retrieval for chat context at scale.
- Touch-optimized mobile UX with proper table → card collapse below a breakpoint.

---

## Testing strategy

**84 tests across 11 files** with Vitest + React Testing Library + jsdom + fake-indexeddb.

Coverage areas:

- **Pure logic** — biomarker status computation, CSV parsing, extraction-response schema, history aggregation, trends data grouping, trend formatters.
- **Prompt builders** — chat system prompt structure (disclaimer presence, `<data>` tag wrapping), context trimming.
- **Validators** — file validation (size, type, MIME guards).
- **One component test** — `DraftBiomarkerRow` end-to-end through the real Dexie repository (via `fake-indexeddb`), exercising the click-outside / blur-with-null-relatedTarget commit paths.

Not tested (deliberately):

- **Full UI rendering** — Recharts, Markdown rendering, focus rings. These are visual properties best caught by eyeballing the running app, not by jsdom assertions.
- **Real Gemini API integration** — non-deterministic and flaky in CI. The boundary is mocked; the wiring is visually verified during dev.

---

## Roadmap / known limitations

- Mobile experience is acceptable but not optimized.
- No authentication — single-user local-only.
- No "show original document" view alongside extracted biomarkers.
- No undo on delete (inline confirmation pattern only).
- Chat context trimmed to 10 most recent tests; older tests are summarized away in the prompt.
- HEIC support depends on Gemini's server-side decoder. If Gemini fails to decode, the API returns a focused 415 nudging the user to JPG/PNG.

---

## Deployment

Smart Blood is designed for Vercel.

1. Push the repo to GitHub (private recommended for an assignment).
2. Go to <https://vercel.com> → **New Project** → **Import** from GitHub.
3. Framework auto-detects as Next.js. Root directory: `./`. Build command: `next build` (default).
4. **Environment variables** → add `GEMINI_API_KEY` with the same value used in `.env.local`.
5. **Deploy**. Build time is ~2 minutes.

The Vercel free tier (Hobby) is sufficient for this MVP.

---

## License

MIT — see [LICENSE](./LICENSE).

## Acknowledgments

Genesis Technology Partners — assignment context.
