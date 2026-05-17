# Engineering Guidelines

**Annual account PDF checker (Netherlands)** — A Next.js full-stack MVP that compares annual account PDFs against an SRA Excel checklist, using RAG and AI to produce auditable check results with evidence, reasoning, confidence, and page references. Source documents may be in Dutch; the **application UI and all user-facing copy are English**.

This document is the authoritative engineering reference for all implementation work on this project. Read it before making changes.

---

## Table of Contents

1. [Project Principles](#1-project-principles)
2. [Implementation Order](#2-implementation-order)
3. [Clean Code Rules](#3-clean-code-rules)
4. [SOLID Principles Applied Pragmatically](#4-solid-principles-applied-pragmatically)
5. [Database and Prisma Guidelines](#5-database-and-prisma-guidelines)
6. [Recommended Folder Structure](#6-recommended-folder-structure)
7. [Architecture Boundaries](#7-architecture-boundaries)
8. [Data Flow](#8-data-flow)
9. [Error Handling Guidelines](#9-error-handling-guidelines)
10. [TypeScript Guidelines](#10-typescript-guidelines)
11. [AI and RAG Guidelines](#11-ai-and-rag-guidelines)
12. [Frontend Design System Guidelines](#12-frontend-design-system-guidelines)
13. [Server-Side Rendering Guidelines](#13-server-side-rendering-guidelines)
14. [Testing Guidelines](#14-testing-guidelines)
15. [Naming Conventions](#15-naming-conventions)
16. [Rules for AI-assisted Implementation](#16-rules-for-ai-assisted-implementation)

---

## 1. Project Principles

This project prioritizes long-term maintainability over short-term speed tricks. Every decision should make the codebase easier for the next developer (human or AI) to understand and extend.

### Core priorities

| Priority | What it means for this project |
|----------|--------------------------------|
| **Maintainability** | Clear modules for PDF parsing, Excel filtering, RAG retrieval, and AI scoring. Changes to one concern should not ripple unpredictably through the app. |
| **Readability** | Code should read like documentation. Prefer explicit names (`filterChecklistByCompanyType`) over abbreviations. |
| **Explicit boundaries** | UI, server actions, services, feature logic, and infrastructure (DB, storage, AI) live in separate layers with defined responsibilities. |
| **Testability** | Parsing, filtering, chunking, retrieval ranking, and AI output validation must be unit-testable without a browser or live database where possible. |
| **Pragmatic MVP delivery** | Ship a working end-to-end flow first. Avoid gold-plating abstractions, plugins, or microservices until the core pipeline is proven. |
| **Database-first implementation** | Define the Prisma schema and migrations before building backend services. Build the backend before the frontend. The schema models the domain; the UI reflects it—it does not invent it. |

### Product-specific principles

- **Auditability**: Accountants need to trust results. Every check result must link to evidence, reasoning, confidence, and page references—not just a boolean.
- **Deterministic ingestion**: PDF and Excel parsing must be predictable and reproducible. AI is used for assessment, not for parsing file formats.
- **Safe uncertainty**: When evidence is insufficient, the status must be `undetermined` in the database—never a guessed pass or fail. Show **Undetermined** (or equivalent clear English) in the UI.
- **Minimal sensitive data**: Store only what is needed. Keep raw files in object storage; keep structured metadata and results in PostgreSQL.

### Language and copy

- **English everywhere in the product UI**: labels, buttons, errors, empty states, status badges, tooltips, and page titles.
- **English in code and database**: identifiers, enums, logs, and developer-facing messages (see [Database and Prisma Guidelines](#5-database-and-prisma-guidelines)).
- **English for AI outputs shown to users**: reasoning text and structured status values use English (`satisfied`, `not_satisfied`, `undetermined`). Prompts should instruct the model accordingly.
- **Source content is unchanged**: text extracted from uploaded PDFs or Excel files may be Dutch (or mixed). Display quotes and checklist descriptions as ingested—do not translate in the MVP.
- **No Dutch UI strings**: do not add i18n or Dutch copy “for accountants” unless explicitly requested later. Excel filter codes such as `i+d` are data values, not UI language.

| Layer | Language |
|-------|----------|
| UI / UX copy | English |
| Schema, code, enums | English |
| AI reasoning (user-visible) | English |
| Uploaded PDF/Excel content | As in source files |

---

## 2. Implementation Order

Follow this order strictly. Do not skip ahead.

| Step | Deliverable | Notes |
|------|-------------|-------|
| **1** | Engineering guidelines | This document. |
| **2** | Prisma schema and database models | Clean schema, enums, relations, indexes, migrations. Include BetterAuth models. |
| **3** | Backend services and server actions | Use cases, file upload orchestration, analysis lifecycle. |
| **4** | AI/RAG pipeline | Chunking, retrieval, prompts, structured AI output, validation. |
| **5** | Frontend design system | Tokens, primitives, reusable components. |
| **6** | Frontend pages and components | Dashboard, upload, analysis detail, results tables. |
| **7** | Testing and polish | Unit tests for business logic; UX refinements. |

### Hard rules

- **Do not jump directly into UI** before the database schema and backend boundaries are clean and stable.
- **Do not create database tables ad hoc** because a screen needs a field. Update the Prisma schema first, then migrate, then implement backend logic, then UI.
- **Do not embed business logic in React components** during early implementation. Build services and feature modules first.

When in doubt: schema → backend → AI pipeline → design system → pages.

---

## 3. Clean Code Rules

### Naming and structure

- Use **clear, descriptive names** for files, functions, variables, and types. Names should reveal intent (`parsePdfPages`, not `process`).
- Keep **functions small and focused**. One function should do one thing. If a function needs a comment block to explain its sections, split it.
- Prefer **explicit types** over implicit `any`. TypeScript strict mode is required.

### Side effects and purity

- **Avoid hidden side effects**. A function named `parseExcelSheet` should not also write to the database unless that is explicit in its name and location (e.g. a service method).
- Prefer **pure functions** for:
  - Excel parsing and row normalization
  - Checklist filtering (e.g. company type `i+d`)
  - PDF text extraction per page
  - Text chunking with page reference preservation
  - Retrieval ranking and similarity scoring
  - Mapping validated AI output to domain status enums

Pure functions are easier to test and reason about.

### Abstraction and duplication

- **Avoid premature abstraction**. Do not introduce a generic `Pipeline<T>` framework before a second real use case exists.
- **Avoid duplicated business logic**. Shared rules (e.g. `i+d` filter, status mapping, evidence validation) live in one feature module; UI and actions call into it.
- **Do not copy-paste** parsing or scoring logic between server actions and API routes. Extract to `features/` or `server/services/`.

### Input validation and errors

- **Validate external input at boundaries**: HTTP uploads, form data, webhooks, AI JSON responses, environment variables.
- **Fail loudly and clearly for developer errors**: invalid configuration, missing env vars, impossible state transitions → throw with context.
- **Never swallow errors silently**. Empty `catch` blocks are forbidden. If you catch, you must log, rethrow, or return a typed error result.

```ts
// Bad
try {
  await runAnalysis(id);
} catch {}

// Good
try {
  await runAnalysis(id);
} catch (error) {
  logger.error({ analysisId: id, error }, 'Analysis failed');
  throw new AnalysisRunError('Analysis failed', { cause: error });
}
```

---

## 4. SOLID Principles Applied Pragmatically

SOLID is a guide, not a religion. Apply it where it reduces coupling and clarifies responsibilities—not everywhere by default.

### Single Responsibility Principle (SRP)

**One reason to change per module.**

| Module | Single responsibility |
|--------|----------------------|
| `features/documents/parse-pdf-pages.ts` | Extract text per PDF page |
| `features/checklist/parse-excel-sheet.ts` | Parse first Excel sheet into rows |
| `features/checklist/filter-by-company-type.ts` | Filter rows where company type is `i+d` |
| `features/rag/chunk-document.ts` | Split page text into chunks with page refs |
| `features/ai/score-checklist-item.ts` | Call AI and return structured assessment |
| `server/services/analysis-service.ts` | Orchestrate analysis lifecycle and persistence |

Do not put PDF parsing inside a React component or a server action body.

### Open/Closed Principle (OCP)

**Open for extension, closed for modification** where variation is real.

- Adding a new Excel column mapping → new parser adapter or config, not a 500-line `switch` in one file.
- Adding a new AI provider → new implementation of `AiCompletionClient`, not edits scattered across services.
- Adding a new checklist source format → new feature module; existing SRA Excel flow stays unchanged.

### Liskov Substitution Principle (LSP)

**Implementations must be interchangeable without breaking callers.**

- `LocalFileStorage` and `S3FileStorage` both implement `FileStorage`; `uploadFile` and `getSignedUrl` behave consistently.
- `OpenAiCompletionClient` and `AnthropicCompletionClient` both honor the same interface contract and error types.
- Mock implementations used in tests must satisfy the same contracts as production code.

### Interface Segregation Principle (ISP)

**Prefer small, focused interfaces over fat ones.**

```ts
// Good: narrow ports
interface AiCompletionClient {
  completeStructured<T>(input: StructuredCompletionInput<T>): Promise<T>;
}

interface AnalysisRepository {
  findByIdForUser(id: string, userId: string): Promise<Analysis | null>;
  updateStatus(id: string, status: AnalysisStatus): Promise<void>;
}

// Avoid: one giant "do everything" repository
interface AppRepository {
  /* users, sessions, analyses, files, chunks, AI runs, ... */
}
```

### Dependency Inversion Principle (DIP)

**High-level modules depend on abstractions, not concretions.**

- `AnalysisService` depends on `FileStorage`, `AiCompletionClient`, and repository interfaces—not on `fs`, `fetch` to OpenAI, or raw Prisma calls sprinkled inline.
- Wire concrete implementations in a single composition root (e.g. `lib/db`, `lib/storage`, `features/ai/providers`).
- Authentication: route handlers and actions call `auth.api.getSession()` or a thin `requireAuth()` helper—not hand-rolled cookie parsing.

---

## 5. Database and Prisma Guidelines

### Stack

- **PostgreSQL** is the required database.
- **Prisma ORM** is the required data access layer.
- **BetterAuth** handles authentication; its Prisma models must follow the [Better Auth Prisma adapter](https://www.better-auth.com/docs/adapters/prisma) requirements.

### Schema-first rules

1. **Start with a clean Prisma schema** before implementing backend logic.
2. Use **clear model names** in PascalCase (`Analysis`, `CheckResult`, not `TblAnalysis`).
3. Use **explicit relations** with `@relation` and meaningful relation field names.
4. Use **enums** for stable statuses—not free-form strings in the database.
5. Add **indexes** on foreign keys and commonly queried fields (`analysisId`, `userId`, `status`, `createdAt`).
6. Keep **AI outputs traceable** to `AiRun`, `ChecklistItem`, `DocumentChunk`, and `EvidenceReference`.
7. Store **evidence as structured data** (JSON columns or related rows)—not only prose in a single text field.
8. **Avoid storing unnecessary sensitive data** (passwords, full file contents in DB).
9. **Raw uploaded files** live in object storage (local disk for dev, S3-compatible for prod)—not in PostgreSQL `Bytes` columns.
10. Store **file metadata** in the database: path, mime type, size, checksum, `UploadedFileType`.
11. Use **migrations intentionally**. Every schema change gets a migration with a clear name.
12. **Do not create tables ad hoc** from UI requirements. Update `schema.prisma` first.

### BetterAuth models

BetterAuth requires auth-related models. Generate or align them using the official CLI after auth configuration is defined:

```bash
npx auth@latest generate
```

Typical models (names may vary slightly with plugins; follow generated schema):

| Model | Purpose |
|-------|---------|
| `User` | Application user |
| `Session` | Active sessions |
| `Account` | OAuth / credential provider accounts |
| `Verification` | Email or token verification |

Extend `User` with relations to domain models (e.g. `analyses Analysis[]`). Do not rename BetterAuth tables without updating BetterAuth configuration.

### Suggested domain models

```mermaid
erDiagram
  User ||--o{ Analysis : owns
  Analysis ||--o{ UploadedFile : has
  Analysis ||--o{ ChecklistItem : has
  Analysis ||--o{ DocumentPage : has
  Analysis ||--o{ AiRun : has
  DocumentPage ||--o{ DocumentChunk : has
  ChecklistItem ||--o{ CheckResult : has
  CheckResult ||--o{ EvidenceReference : has
  DocumentChunk ||--o{ EvidenceReference : supports
```

| Model | Responsibility |
|-------|----------------|
| `User` | Auth user; owns analyses |
| `Session` | BetterAuth session |
| `Account` | BetterAuth linked accounts |
| `Verification` | BetterAuth verification tokens |
| `Analysis` | One upload-and-check run (PDF + Excel pair) |
| `UploadedFile` | Metadata for PDF or Excel file in storage |
| `ChecklistItem` | One row from filtered SRA checklist |
| `DocumentPage` | One page of parsed PDF text |
| `DocumentChunk` | Text chunk with page reference(s) for RAG |
| `CheckResult` | AI assessment for one checklist item |
| `EvidenceReference` | Quote, page number, link to chunk |
| `AiRun` | Audit log for an AI call (model, tokens, status) |

### Suggested enums

```prisma
enum AnalysisStatus {
  pending
  parsing
  indexing
  checking
  completed
  failed
}

enum UploadedFileType {
  annual_account_pdf
  sra_checklist_excel
}

enum CheckResultStatus {
  satisfied
  not_satisfied
  undetermined
}

enum AiProvider {
  openai
  anthropic
  azure
}

enum AiRunStatus {
  queued
  running
  succeeded
  failed
}
```

- `CheckResultStatus.undetermined` is **mandatory** when no supporting evidence exists in the document.
- **Schema, code, and UI use English** for statuses and labels (e.g. Satisfied, Not satisfied, Undetermined).
- Use `AnalysisStatus` to drive UI progress and retry logic.
- `AiRun` records provider, model id, prompt version, token usage, latency, and error details for debugging.

### Field design notes

- `ChecklistItem`: store stable identifiers from Excel (row index, requirement code, description, company type).
- `DocumentChunk`: `pageNumber`, `startOffset`, `endOffset`, `content`, optional `embedding` (or separate vector table if needed later).
- `CheckResult`: `status`, `reasoning`, `confidence` (0–1 or enum), relation to `AiRun`.
- `EvidenceReference`: `quote`, `pageNumber`, `documentChunkId`, optional highlight offsets.

---

## 6. Recommended Folder Structure

Use a `src/` directory for application code. The current scaffold has `app/` at the project root; **migrate to `src/app/`** when backend work begins and update `tsconfig.json` paths:

```json
"paths": {
  "@/*": ["./src/*"]
}
```

### Directory layout

```
src/
  app/
    (auth)/
      sign-in/
      sign-up/
    (protected)/
      dashboard/
      analyses/
        [analysisId]/
    api/
      auth/
      upload/
      analyses/
  components/
    ui/
    layout/
    forms/
    auth/
    upload/
    analyses/
  features/
    auth/
    analyses/
    checklist/
    documents/
    rag/
    ai/
  lib/
    db/
    env/
    errors/
    storage/
    utils/
  server/
    actions/
    services/
  types/

prisma/
  schema.prisma
  migrations/

docs/
  engineering-guidelines.md
```

### What belongs where

| Location | Belongs | Does not belong |
|----------|---------|-----------------|
| `src/app/` | Routes, layouts, page components, `loading.tsx`, `error.tsx`, route handlers | Business logic, Prisma queries, parsing |
| `src/components/` | Presentational UI, design system primitives | Data fetching, auth checks, domain rules |
| `src/features/` | Domain logic: parsers, filters, chunking, RAG, AI prompts, validators | Direct React hooks (unless feature-specific client hook) |
| `src/lib/` | DB client, env validation, error classes, storage client, shared utils | Feature-specific checklist rules |
| `src/server/actions/` | Thin orchestration: validate input, call service, revalidate paths | PDF/Excel parsing, AI prompts |
| `src/server/services/` | Application use cases, transaction boundaries | JSX, CSS |
| `src/types/` | Truly cross-cutting types | Feature-specific types (keep in `features/*/types.ts`) |
| `prisma/` | Schema and migrations only | Application code |

### Feature module examples

- `features/checklist/` — Excel parse, `i+d` filter, row types
- `features/documents/` — PDF per-page parse, page types
- `features/rag/` — chunking, embedding (optional), retrieval
- `features/ai/` — prompts, provider client, output Zod schemas
- `features/analyses/` — status transitions, DTO mappers
- `features/auth/` — BetterAuth config helpers, `requireAuth`

---

## 7. Architecture Boundaries

### Layer rules

| Layer | Responsibility |
|-------|----------------|
| **UI components** | Render props and UI state only. No business logic. |
| **Server Components** | Fetch and compose data; pass serializable props to children. |
| **Client Components** | Interactivity only: forms, uploads, filters, modals, interactive tables. |
| **Server actions** | Orchestrate use cases: auth check → validate → call service → return result. |
| **Services** | Application use cases, transactions, coordinate features + DB. |
| **Feature modules** | Domain-specific deterministic logic and AI/RAG orchestration. |
| **Lib / infra** | Prisma client, storage, env, shared errors. |

### Hard boundaries

- **UI components must not contain business logic** (no checklist filtering in JSX).
- **Server actions must not contain parsing logic** — delegate to `features/` or `services/`.
- **Database access is isolated through Prisma** — typically in services or dedicated repositories under `lib/db` or `server/services`.
- **AI provider calls are isolated behind interfaces** in `features/ai/`.
- **Auth logic is centralized** — BetterAuth config in `features/auth/` or `lib/`, `requireAuth()` for protected entry points.
- **Parsing logic is deterministic and testable** — no LLM for Excel or PDF structure extraction in MVP.

```mermaid
flowchart TB
  UI[Components_and_RSC]
  Actions[ServerActions]
  Services[ServerServices]
  Features[FeatureModules]
  Infra[Lib_DB_Storage_AI]
  UI --> Actions
  Actions --> Services
  Services --> Features
  Features --> Infra
```

---

## 8. Data Flow

End-to-end pipeline for one analysis run:

```mermaid
flowchart LR
  Upload[User_uploads_PDF_and_Excel]
  Auth[Session_check]
  Create[Create_Analysis_record]
  Meta[Store_file_metadata]
  Excel[Parse_Excel_sheet_1]
  Filter[Filter_company_type_i_plus_d]
  PDF[Parse_PDF_per_page]
  Pages[Store_DocumentPages]
  Chunks[Create_chunks_with_page_refs]
  Embed[Optional_embeddings]
  RAG[Retrieve_chunks_per_item]
  AI[AI_structured_assessment]
  Validate[Validate_AI_output]
  Store[Store_CheckResults_and_evidence]
  Display[Dashboard_display]

  Upload --> Auth --> Create --> Meta
  Meta --> Excel --> Filter
  Meta --> PDF --> Pages --> Chunks --> Embed
  Filter --> RAG
  Chunks --> RAG
  RAG --> AI --> Validate --> Store --> Display
```

### Step-by-step

1. **User uploads** annual account PDF and SRA Excel checklist (authenticated).
2. **Authentication / session check** — reject unauthenticated requests.
3. **Create `Analysis` record** with status `pending`.
4. **Store uploaded files** in object storage; persist `UploadedFile` rows with type, path, size, mime.
5. **Parse Excel** — first sheet only; normalize rows to `ChecklistItem` candidates.
6. **Filter checklist** — keep rows where company type is `i+d`.
7. **Parse PDF per page** — extract text; create `DocumentPage` rows.
8. **Create chunks** — split page text; preserve `pageNumber` on each `DocumentChunk`.
9. **Optionally create embeddings** for vector retrieval (or use lexical retrieval for MVP).
10. **For each checklist item** — retrieve relevant chunks (RAG); include page numbers in context.
11. **Call AI model** with structured prompt and checklist item context.
12. **Validate AI output** with Zod; map to `CheckResultStatus`.
13. **Store `CheckResult`** with reasoning, confidence, `EvidenceReference` rows, linked `AiRun`.
14. **Update `Analysis` status** to `completed` or `failed`.
15. **Display results** on dashboard and analysis detail pages with evidence and page refs.

---

## 9. Error Handling Guidelines

### Categories and handling

| Category | Examples | Handling |
|----------|----------|----------|
| **User-facing** | Invalid file type, file too large, analysis not found | Safe, non-technical message in UI. No stack traces. Use typed error codes internally. |
| **Developer** | Missing `DATABASE_URL`, misconfigured auth | Throw on startup or fail fast in dev. Log full context server-side. |
| **Parsing** | Corrupt PDF, unexpected Excel layout | Set analysis status `failed`; store parse error summary on `Analysis` or `AiRun`; show user-friendly "could not read file" message. |
| **File validation** | Wrong mime, empty file | Reject at upload boundary with Zod + server validation before storage. |
| **Authentication** | Missing session, expired session | Redirect to sign-in; return 401 from API routes. |
| **Database constraints** | Unique violation, FK missing | Map to domain errors; log constraint name; never expose raw SQL to users. |
| **AI provider** | Timeout, rate limit, 5xx | Retry with backoff where appropriate; record failed `AiRun`; partial results only if explicitly designed. |
| **Invalid AI JSON** | Schema mismatch, hallucinated fields | Do not persist invalid result; retry once if configured; else `CheckResultStatus.undetermined` or mark item failed with error flag. |
| **Missing evidence** | Empty retrieval, no quotes | Status **must** be `undetermined` — never infer `satisfied` or `not_satisfied`. |

### Principles

- **Distinguish** operational errors (retry) from programmer errors (fix code).
- **Log structured context**: `analysisId`, `checklistItemId`, `aiRunId`, provider, model.
- **Never swallow errors** — see [Clean Code Rules](#3-clean-code-rules).
- Use a small set of **custom error classes** in `lib/errors/` (e.g. `ValidationError`, `NotFoundError`, `AnalysisRunError`).

---

## 10. TypeScript Guidelines

### Compiler and strictness

- Enable **`strict: true`** (already configured).
- **No implicit `any`**. Use `unknown` and narrow, or define proper types.
- Prefer **`satisfies`** and const assertions for config objects.

### Validation

- Use **Zod** for all external input: uploads, API bodies, env vars, AI JSON responses.
- Parse at the boundary; work with typed objects inside the app.

### Type organization

- Define **domain types close to feature modules** (`features/checklist/types.ts`).
- Avoid large global type files unless types are genuinely shared across features.
- Prefer **discriminated unions** for statuses and result variants.

### Prisma types

- Derive types with `Prisma.*GetPayload` or generated model types in **services**.
- **Map to view DTOs** before passing to UI — do not leak every database field and relation into components.

### Example types

```ts
// features/analyses/types.ts
export type AnalysisStatus =
  | 'pending'
  | 'parsing'
  | 'indexing'
  | 'checking'
  | 'completed'
  | 'failed';

// features/analyses/types.ts
export type CheckResultStatus =
  | 'satisfied'
  | 'not_satisfied'
  | 'undetermined';

// features/analyses/types.ts
export type EvidenceReference = {
  id: string;
  pageNumber: number;
  quote: string;
  documentChunkId: string;
  startOffset?: number;
  endOffset?: number;
};

export type CheckResultView = {
  id: string;
  checklistItemId: string;
  status: CheckResultStatus;
  reasoning: string;
  confidence: number;
  evidence: EvidenceReference[];
};
```

### Zod example for AI output

```ts
import { z } from 'zod';

export const aiCheckResultSchema = z.object({
  status: z.enum(['satisfied', 'not_satisfied', 'undetermined']),
  reasoning: z.string().min(1),
  confidence: z.number().min(0).max(1),
  evidence: z.array(
    z.object({
      quote: z.string().min(1),
      pageNumber: z.number().int().positive(),
      chunkId: z.string().uuid(),
    })
  ),
});

export type AiCheckResult = z.infer<typeof aiCheckResultSchema>;
```

---

## 11. AI and RAG Guidelines

### Trust and validation

- **Never trust raw LLM output.** Always parse and validate with Zod before persisting.
- If validation fails after retry, record a failed `AiRun` and set item status to `undetermined` or mark the analysis failed—do not save unvalidated JSON.

### Evidence and status

- If **no evidence** is found in retrieved chunks (or AI returns empty evidence), status **must** be `undetermined`.
- **Quotes must be traceable** to `DocumentChunk` and `pageNumber`. Store `EvidenceReference` rows, not only inline strings.

### Module boundaries

- AI calls live in **`features/ai/`** (client, prompts, schemas).
- Retrieval lives in **`features/rag/`** (chunking, search, ranking).
- Services coordinate both; UI never calls the provider directly.

### Prompts

- **Version or centralize prompts** (e.g. `features/ai/prompts/checklist-item-v1.ts`).
- Include in `AiRun`: `promptVersion`, model id, provider enum.
- Prompts should request **structured JSON** matching Zod schemas—not free prose for machine consumption.
- Prompts must require **English** for `reasoning` and enum status values. Evidence `quote` fields should be verbatim from the document (may be Dutch).

### Retrieval

- Retrieved chunks **must include page numbers** in metadata passed to the model.
- Prefer top-k retrieval with a minimum similarity threshold; empty retrieval → `undetermined` without calling AI (optional optimization) or call AI with explicit "no context" handling.

### Privacy and audit

- **Avoid sending unnecessary sensitive data** to the model (trim chunks, redact if required).
- **Store `AiRun` metadata**: provider, model, tokens, latency, status, error message, prompt version—for debugging and auditability.

---

## 12. Frontend Design System Guidelines

Build the frontend **after** the database and backend are stable. Until then, invest in schema, services, and the AI/RAG pipeline.

### Rendering strategy

- **Prefer Server Components** for pages, lists, summaries, and read-only result views.
- **Use Client Components only when needed**: forms, file upload, filters, modals, drawers, sortable/filterable tables.

### Design principles for accountants

- **Clarity** — obvious English labels, plain language, no jargon in the UI.
- **Trust** — show confidence, reasoning, and source quotes.
- **Evidence and reviewability** — page numbers, expandable evidence, link from result to source chunk context.
- **Professional and calm** — simple dashboard, generous whitespace, restrained color.

### Component categories

Build reusable components under `src/components/ui/` and domain wrappers under `src/components/analyses/` etc.

| Category | Examples |
|----------|----------|
| Primitives | `Button`, `Input`, `Textarea`, `Select`, `Badge`, `Card` |
| Data display | `Table`, `StatusBadge`, `EvidenceList`, `ResultTable` |
| Feedback | `EmptyState`, `ErrorState` |
| Layout | `PageHeader`, `SectionHeader` |
| Domain | `FileUpload`, `AnalysisSummaryCard` |

### Design tokens

Define tokens as CSS variables (e.g. in `globals.css`) and map through Tailwind v4:

| Token group | Examples |
|-------------|----------|
| **Spacing** | `--space-1` … `--space-8` for consistent padding and gaps |
| **Radius** | `--radius-sm`, `--radius-md`, `--radius-lg` |
| **Border** | `--border-default`, `--border-muted` |
| **Text** | `--foreground`, `--muted-foreground` |
| **Surface** | `--background`, `--card`, `--muted` |
| **Status colors** | `--status-success`, `--status-warning`, `--status-error`, `--status-neutral` for `satisfied`, `not_satisfied`, `undetermined`, in-progress; pair with English labels (e.g. Satisfied, Not satisfied, Undetermined) |
| **Typography** | `--font-sans`, scale: `text-sm`, `text-base`, `text-lg`, `text-xl` for hierarchy |

### Styling rules

- **Avoid one-off styling** — extend primitives, do not duplicate button styles per page.
- **Use accessible components** — labels, focus states, keyboard navigation, sufficient contrast.
- **Keep dashboard UI simple** — one primary action per screen; progressive disclosure for evidence details.

---

## 13. Server-Side Rendering Guidelines

### Default to RSC

- **Pages and layouts** are Server Components unless they need hooks or browser APIs.
- **Fetch analysis and result data on the server** in page components or dedicated data loaders in services.
- Pass **serializable props** to client children (upload forms, interactive tables).

### Client-side data

- **Do not fetch protected data from Client Components** when the same data can be loaded in a parent Server Component.
- If client refresh is needed after upload, use **server actions + `revalidatePath`** rather than duplicating fetch logic client-side.

### Loading and errors

- Provide explicit **`loading.tsx`** and **`error.tsx`** for protected routes (`/analyses`, `/analyses/[analysisId]`).
- Show analysis pipeline status (`parsing`, `checking`) from server-read `AnalysisStatus` — avoid client polling unless required; prefer short polling or future SSE only if needed.

### JavaScript budget

- **Keep client-side JavaScript minimal** — fewer `"use client"` boundaries means smaller bundles and simpler security review.

---

## 14. Testing Guidelines

### Must unit test (MVP)

| Area | What to test |
|------|----------------|
| Excel parsing | First sheet, column mapping, edge rows |
| Checklist filtering | Only `i+d` rows retained |
| PDF chunking | Page boundaries preserved, chunk metadata |
| Retrieval ranking | Cosine similarity or lexical rank ordering |
| AI output validation | Zod schema acceptance and rejection |
| Status mapping | No evidence → `undetermined` |
| Services | Key functions with mocked Prisma/storage where valuable |

### Optional for MVP

- Component snapshot tests
- E2E Playwright flows

### Conventions

- Use **Vitest** for unit tests (add when implementing step 7).
- Co-locate tests as `*.test.ts` next to source or in `__tests__` beside feature modules.
- **Business logic must be testable without a browser** — if it is not, move logic out of components.

---

## 15. Naming Conventions

| Entity | Convention | Example |
|--------|------------|---------|
| Files (modules) | `kebab-case.ts` | `parse-pdf-pages.ts` |
| React components | `PascalCase.tsx` | `AnalysisSummaryCard.tsx` |
| Functions | `camelCase`, verb-first | `filterChecklistByCompanyType` |
| Server actions | `camelCase`, suffix `Action` | `createAnalysisAction` |
| Services | `PascalCase`, suffix `Service` | `AnalysisService` |
| Types / interfaces | `PascalCase` | `CheckResultView` |
| Type aliases (status unions) | `PascalCase` | `AnalysisStatus` |
| Prisma models | `PascalCase` singular | `CheckResult` |
| Prisma fields | `camelCase` | `pageNumber` |
| Prisma enums | `PascalCase` name, English `snake_case` values (be consistent) | `CheckResultStatus.satisfied` |
| Database tables | `snake_case` plural via `@@map` if needed | `@@map("check_results")` |
| Env vars | `SCREAMING_SNAKE_CASE` | `DATABASE_URL` |
| Feature folders | plural or singular domain noun | `features/checklist/` |

---

## 16. Rules for AI-assisted Implementation

When using Cursor or other AI coding assistants on this repository:

1. **Read and follow this guide** before making changes.
2. **Respect implementation order**: Prisma schema first → backend → AI/RAG → design system → frontend.
3. **Keep changes small and focused** — one concern per PR or session.
4. **Avoid unrelated refactors** — do not reformat or rename unrelated files.
5. **Explain architectural decisions briefly** in PR descriptions or comments when non-obvious.
6. **Preserve existing boundaries** — do not move parsing into components or Prisma into UI.
7. **Add or update tests** when business logic changes.
8. **Prefer simple, explicit code** over clever abstractions.
9. **Ask for clarification only when blocked** — not for every minor choice covered here.
10. **Never introduce a new dependency without explaining why** in the PR or commit message.
11. **Prefer reusable Server Components** where interactivity is not required.
12. **Keep the design system consistent** — use primitives, do not invent new button styles per page.
13. **Do not implement UI** before confirming schema and service APIs exist for the data being displayed.
14. **Use English** in schema, code, UI copy, and user-visible AI text. Do not add Dutch UI strings. Preserve uploaded document text as-is in evidence displays.

---

*Last updated: engineering guidelines v1.1 — English UI; English schema and code.*
