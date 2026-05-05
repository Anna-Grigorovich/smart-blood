# Smart Blood

## Project Overview

Smart Blood — Genesis Technology Partners test assignment. Front-end MVP for a longevity product where users upload blood test results, AI extracts biomarkers, users review/correct them, see trends over time, and chat with AI about their health data.

Evaluated on: product completeness, UX quality, technical design, integration realism, code quality, thoughtfulness in open-ended decisions.

## Stack

- Next.js 14+ App Router, TypeScript (strict mode)
- Tailwind CSS + shadcn/ui
- Zustand (state), Dexie.js (IndexedDB persistence)
- Recharts (charts)
- Google Gemini 2.5 Flash via `@google/generative-ai` (extraction AND chat — single provider)
- zod (validation), react-dropzone, date-fns, react-markdown
- Vitest + @testing-library/react (tests)
- Deploy: Vercel

## Architecture

Feature-based:

```
/src
  /app            — Next.js routes + /api routes for AI calls
  /features       — upload, review, history, trends, chat
  /shared/ui      — shadcn components
  /shared/lib     — utils
  /shared/storage — Dexie + repository abstractions
  /shared/store   — Zustand
  /shared/types   — shared TS types
  /shared/schemas — zod schemas
```

Key principle: storage abstracted behind repository pattern. Components never talk to Dexie directly.

## Data Schema

- **BloodTest**: `id`, `uploadedAt`, `sourceFileName`, `sourceFileType` (`'pdf'|'image'|'csv'`), `testDate?`, `notes?`
- **Biomarker**: `id`, `testId`, `name`, `value`, `unit`, `referenceMin?`, `referenceMax?`, `status` (`'normal'|'high'|'low'|'unknown'`), `confidence` (`'high'|'medium'|'low'`), `userVerified`
- **ChatMessage**: `id`, `role` (`'user'|'assistant'`), `content`, `createdAt`

## Design Decisions

- Single user, no auth — local-only MVP
- Gemini Flash for both extraction and chat — same provider, cost-efficient
- Confidence flags on biomarkers — low-confidence values visually flagged
- User can edit any value → marks `userVerified=true`
- Reference ranges from document; if absent, `status='unknown'`
- Units stored as-is, no auto-conversion. Group by `(name+unit)` in trends
- Medical disclaimer on chat page + in chat system prompt
- Empty states everywhere with clear CTAs
- Streaming chat responses
- Server-side AI calls only — keys never in client bundle

## Code Standards

- TypeScript strict, no `any` without justification
- No commented-out code
- File naming: kebab-case files, PascalCase components, camelCase utils
- Conventional commits (`feat`/`fix`/`chore`/`refactor`/`test`/`docs`)
- Run `tsc --noEmit` and tests after major changes

## MCP Tools

- **context7** — use for up-to-date documentation on Next.js, shadcn, Dexie, Recharts, Zustand, Gemini SDK. ALWAYS query Context7 before implementing features that use these libraries to get current API. This is critical for code correctness.

## Working Style

- Work autonomously on standard dev tasks
- Ask only on real architectural decisions
- After each logical chunk, give brief summary
- When uncertain about library API, use Context7 MCP rather than guessing

## Out of Scope

- Authentication, real backend, mobile app, i18n, custom UI library, real-time sync, custom PDF parser
