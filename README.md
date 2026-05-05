# Smart Blood

Front-end MVP for a longevity product. Upload a blood test (PDF / image / CSV), let AI extract the biomarkers, review and correct the values, see trends across uploads, and chat with an AI about your results — all running locally in the browser.

Built as a test assignment for **Genesis Technology Partners**.

## Setup

```bash
npm install
cp .env.example .env.local   # then add your GEMINI_API_KEY
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Get a free Gemini API key at <https://aistudio.google.com/app/apikey>.

### Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Next.js dev server. |
| `npm run build` | Production build. |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Run Vitest test suite. |

## Stack

- **Next.js 16 (App Router)** + **TypeScript** (strict)
- **Tailwind CSS v4** + **shadcn/ui**
- **Zustand** for UI state, **Dexie.js** (IndexedDB) for persistence
- **Recharts** for biomarker time-series
- **Google Gemini 2.5 Flash** (`@google/generative-ai`) for both extraction and chat
- **zod** for validation, **react-dropzone** for upload, **date-fns** for dates, **react-markdown** for chat rendering
- **Vitest** + **@testing-library/react** for tests
- Deploy: **Vercel**

## Architecture

```
src/
├─ app/                  Next.js routes (incl. /api routes for AI calls)
├─ features/             upload, review, history, trends, chat
└─ shared/
   ├─ ui/                shadcn primitives + app-wide components (NavHeader …)
   ├─ lib/               utilities (cn, formatters …)
   ├─ storage/           Dexie db + repository abstractions
   ├─ store/             Zustand store
   ├─ types/             shared TypeScript types
   ├─ schemas/           zod schemas
   └─ hooks/             reusable hooks
```

**Key principle:** components never touch Dexie directly — everything goes through a repository (`bloodTestRepository`, `chatRepository`). AI calls live behind `/api/*` routes so the API key never enters the client bundle.

## Supported file formats

Smart Blood accepts:

- **PDF** — typical lab report exports.
- **Images** — JPG, PNG, WEBP, HEIC, HEIF. iPhone HEIC photos work directly with no client-side conversion.
- **CSV** — for structured imports. Header row required: `name,value,unit,reference_min,reference_max` (the last two columns are optional).

Behind the scenes, image and PDF files are sent as `inlineData` (base64) to Google's Gemini 2.5 Flash vision model, which natively decodes every supported format on its end. If Gemini fails to decode a HEIC for any reason the API returns a focused 415 error nudging the user to try a JPG or PNG.

## Roadmap

The foundation in this commit is intentionally a skeleton. The features themselves arrive in subsequent phases:

- **Phase 2** — Upload + Gemini extraction (PDF / image / CSV → structured biomarkers, with confidence flags)
- **Phase 3** — Review screen: editable table, low-confidence warnings, save to Dexie
- **Phase 4** — History list (past uploads, drill-in, delete)
- **Phase 5** — Trends: Recharts time-series grouped by `(name + unit)` with reference bands
- **Phase 6** — Chat: streaming Gemini responses with biomarker context + medical disclaimer
- **Phase 7** — Polish, empty states, deploy to Vercel

## AI Usage Note

Smart Blood uses **Google Gemini 2.5 Flash** for two distinct tasks:

1. **Biomarker extraction** — multimodal: the user's PDF / image / CSV is sent to a server-side route, which prompts Gemini to return a strict JSON shape validated by zod. Confidence per field is requested explicitly and surfaced in the UI.
2. **Chat** — the user's biomarkers (with units and reference ranges) are passed as system context, and Gemini streams an answer in markdown. A medical-safety system prompt and a visible disclaimer are always present.

A single provider keeps cost and integration simple; a single key is required.

## Disclaimer

Smart Blood is **not a medical device** and does not provide medical advice. Extracted values may be incorrect — always cross-check against the original lab report. Discuss results, trends, and any health decisions with a licensed clinician. The chat assistant is informational only.
