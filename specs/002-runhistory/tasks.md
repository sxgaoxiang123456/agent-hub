# Tasks: Run History Page

**Input**: Design documents from `/specs/002-runhistory/`
**Prerequisites**: plan.md (required), spec.md (required for user stories)
**Schema**: `src/shared/schemas/runhistory.ts` (已存在)

**Tests**: Tests are OPTIONAL — only E2E validation tasks are included.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3, US4)
- Include exact file paths in descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Install dependencies and configure Drizzle + Turso

- [x] T001 Install `drizzle-orm`, `@libsql/client`, `drizzle-kit` via pnpm in project root
- [x] T002 Create `drizzle.config.ts` at project root (Turso dialect, schema path `src/db/schema.ts`)
- [x] T003 [P] Add `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` to `.env.local` with placeholder comments

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Database schema, core algorithms, and Playground data collection — MUST complete before ANY user story UI work

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T004 Create `src/db/schema.ts` — define `runs` and `spans` tables with indexes (`createdAt DESC`, `runId+startTime`, `parentId`)
- [x] T005 Create `src/db/index.ts` — initialize Turso client and Drizzle ORM instance
- [x] T006 Run `drizzle-kit generate` to create migration files in `drizzle/migrations/`
- [x] T007 Run `drizzle-kit push` to apply schema to Turso database
- [x] T008 Verify `src/shared/schemas/runhistory.ts` aligns with `src/db/schema.ts` column names and types
- [x] T009 [P] Create `src/lib/runhistory/build-span-tree.ts` — O(n) hash-map algorithm to reconstruct Span tree from flat array
- [x] T010 [P] Create `src/lib/runhistory/cursor-pagination.ts` — encode/decode cursor helper for `(createdAt, id)` composite cursor
- [x] T011 [P] Create `src/lib/runhistory/write-run.ts` — `writeRunAndSpans()` helper that inserts Run + Spans in a batch
- [x] T012 Inject Run/Span collection logic into `src/app/api/playground/stream/route.ts` (record startTime, spans, endTime)
- [x] T013 Use `after()` from `next/server` to async write Run + Spans, non-blocking stream response
- [ ] T014 Verify: trigger a Playground call and confirm records appear in Turso (query via `turso db shell` or drizzle query)

**Checkpoint**: Foundation ready — DB schema migrated, core algorithms implemented, Playground calls persist data. User story implementation can now begin.

---

## Phase 3: User Story 1 — 查看最近的 AI 调用列表 (Priority: P1) 🎯 MVP

**Goal**: Users see a time-descending list of AI calls with status icon, prompt summary, duration, and token count. Supports cursor-based pagination.

**Independent Test**: Open `/runs` page — list renders with real data from Playground calls. Scroll loads more via cursor pagination.

### Implementation for User Story 1

- [x] T015 [P] [US1] Create `src/app/api/runs/route.ts` — `GET` handler with cursor-based pagination (`cursor`, `limit=50`), returns `RunListResponse`
- [x] T016 [P] [US1] Create `src/components/runhistory/run-list-item.tsx` — Server Component rendering one row (status dot + promptSummary + duration + tokens)
- [x] T017 [US1] Create `src/components/runhistory/run-list.tsx` — Client Component with initial data + "Load More" via `fetch(/api/runs?cursor=...)`
- [x] T018 [US1] Wire RunList into `src/components/runhistory/runs-page-client.tsx`
- [x] T019 [US1] Update `src/app/runs/page.tsx` — Server Component fetching first 20 runs via Drizzle, passing to RunsPageClient
- [x] T020 [US1] Handle empty state: when no runs exist, show `EmptyState` illustration and text

**Checkpoint**: User Story 1 is fully functional. Opening `/runs` shows a paginated list of Playground calls. MVP achieved.

---

## Phase 4: User Story 2 — 查看单次调用的完整 Trace 瀑布图 (Priority: P1)

**Goal**: Clicking a list item shows the full Trace waterfall (SVG) with Span timeline, color-coded by type and duration.

**Independent Test**: Click any run in the list → right panel renders SVG waterfall with all spans, correct colors, and time axis.

### Implementation for User Story 2

- [x] T021 [P] [US2] Create `src/app/api/runs/[id]/route.ts` — `GET` handler fetching Run + flat Spans, rebuilding tree via `buildSpanTree()`, returning `Trace` schema
- [x] T022 [P] [US2] Create `src/components/runhistory/trace-waterfall.tsx` — Client Component rendering SVG waterfall:
  - Time axis with tick marks (≤4px step)
  - Span bars with type colors (`llm=indigo`, `tool=emerald`, etc.)
  - Duration color scale (`<200ms=green`, `200-1000ms=yellow`, `>1000ms=red`)
  - Minimum bar width 2px
- [x] T023 [P] [US2] Create `src/components/runhistory/trace-panel.tsx` — Client Component managing selected run state, fetches `/api/runs/[id]`, renders `TraceWaterfall`
- [x] T024 [US2] Wire `RunList` click → `TracePanel` state via `runs-page-client.tsx`
- [x] T025 [US2] Handle missing spans: when a run has no spans, show "本次调用暂无 Trace 数据"

**Checkpoint**: User Stories 1 AND 2 both work. List shows runs; clicking one renders the SVG waterfall.

---

## Phase 5: User Story 3 — 展开 Span 查看输入输出详情 (Priority: P2)

**Goal**: Clicking a Span in the waterfall expands it to show input, output, and error details. Supports collapse. Nested spans indent with dashed connectors.

**Independent Test**: Click any span bar in waterfall → expands showing input/output/error. Click again → collapses. Nested spans show indentation.

### Implementation for User Story 3

- [x] T026 [US3] Add click expand/collapse interaction to `TraceWaterfall` — toggle `expandedIds` state set
- [x] T027 [US3] Create inline `SpanDetail` sub-component in `trace-waterfall.tsx` — renders input/output/error with copy-friendly formatting
- [x] T028 [US3] Implement nested indentation: each `depth` level adds 24px left padding, parent-child dashed connector line in SVG
- [x] T029 [US3] Add "nested too deep" warning: spans with `depth >= 5` render with red border + tooltip

**Checkpoint**: All P1 and P2 stories functional. Span details inspectable, nesting visually clear.

---

## Phase 6: User Story 4 — 筛选调用记录 (Priority: P2)

**Goal**: Filter runs by status (success/error), modelId, and time range. Filters apply server-side with cursor pagination.

**Independent Test**: Select "error" in filter bar → list shows only error runs. Select model + time range → combined filter works. Clear → all runs return.

### Implementation for User Story 4

- [x] T030 [P] [US4] Create `src/components/runhistory/filter-bar.tsx` — Client Component with shadcn/ui Select for status and modelId
- [x] T031 [US4] Update `src/app/api/runs/route.ts` — add `status`, `modelId`, `startTime`, `endTime` query params, apply WHERE clauses before cursor pagination
- [x] T032 [US4] Update `src/components/runhistory/runs-page-client.tsx` — pass filter state to API calls, reset cursor when filters change
- [x] T033 [US4] Add "Clear Filters" button in `FilterBar` resetting all filters to default

**Checkpoint**: All user stories independently functional. Filtering works correctly with pagination.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Edge cases, accessibility, performance, and E2E validation

- [x] T034 [P] Create `src/components/runhistory/empty-state.tsx` — illustration + message for no runs / no filter results
- [x] T035 [P] Add `aria-label` and screen-reader text to SVG waterfall elements (span names, durations, types)
- [x] T036 [P] Implement responsive layout: stack list/waterfall vertically on mobile (<768px)
- [x] T037 [P] Add loading state for `RunList` and `TracePanel` during data fetch
- [x] T038 Format timestamps with `toLocaleString("zh-CN")` in list
- [ ] T039 Add error boundary around `TracePanel` — display friendly message if waterfall render crashes
- [ ] T040 E2E validation: full flow — Playground call → `/runs` page → list visible → click run → waterfall renders → expand span → filter by status

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately
- **Foundational (Phase 2)**: Depends on Setup — BLOCKS all user stories
  - T004–T008 (DB schema) must complete before T009–T014 (algorithms + ingestion)
  - T012–T014 (Playground ingestion) must complete before any UI can display data
- **User Stories (Phase 3–6)**: All depend on Foundational completion
  - US1 (P1) → US2 (P1) — US2 depends on US1's list click interaction
  - US3 (P2) → depends on US2's waterfall rendering
  - US4 (P2) → can start after US1 (needs list), independent of US2/US3
- **Polish (Phase 7)**: Depends on all user stories

### User Story Dependencies

| Story | Depends On | Independent? |
|-------|-----------|--------------|
| US1 (P1) List | Phase 2 | Yes — MVP on its own |
| US2 (P1) Waterfall | US1 + Phase 2 | Needs list click to select run |
| US3 (P2) Span Detail | US2 | Needs waterfall to expand spans |
| US4 (P2) Filter | US1 | Can be done parallel to US2/US3 |

### Parallel Opportunities

- **Phase 1**: All 3 tasks can run in parallel (different concerns)
- **Phase 2**: T009, T010, T011 (algorithms) can run in parallel after T004–T008 (DB)
- **Phase 3 (US1)**: T015 (API) and T016 (item component) can run in parallel
- **Phase 4 (US2)**: T021 (API) and T022 (waterfall SVG) can run in parallel
- **Phase 6 (US4)**: T030 (filter bar UI) can run in parallel with T031 (API filter logic)
- **Phase 7**: T034, T035, T036, T037 (polish items) can all run in parallel

---

## Parallel Example: User Story 1

```bash
# After Phase 2 (Foundational) completes:

# Parallel batch A — API + component (no dependencies between them):
Task: "Create src/app/api/runs/route.ts (GET cursor pagination)"
Task: "Create src/components/runhistory/run-list-item.tsx (row SC)"

# Sequential — depends on batch A:
Task: "Create src/components/runhistory/run-list.tsx (list container + load more)"

# Sequential — depends on list:
Task: "Update src/app/runs/page.tsx (two-column layout)"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (install deps)
2. Complete Phase 2: Foundational (DB + schema + Playground ingestion)
3. Complete Phase 3: User Story 1 (list page)
4. **STOP and VALIDATE**: Open `/runs`, confirm Playground calls appear in list
5. Deploy/demo if ready

### Incremental Delivery

1. Setup + Foundational → DB ready, Playground calls persist
2. Add US1 → List page works → Deploy/Demo (MVP!)
3. Add US2 → Click run → waterfall appears → Deploy/Demo
4. Add US3 → Expand spans → inspect details → Deploy/Demo
5. Add US4 → Filter runs → Deploy/Demo
6. Polish → accessibility, responsive, E2E validation

### Parallel Team Strategy

With multiple developers:

1. Team completes Phase 1 + Phase 2 together
2. Once Foundational is done:
   - Developer A: US1 (list) + US2 (waterfall)
   - Developer B: US4 (filter) — parallel, only needs US1's list
   - Developer C: US3 (span detail) — starts after Developer A's waterfall
3. All converge on Phase 7 (polish)

---

## Task Summary

| Phase | Tasks | Story |
|-------|-------|-------|
| Setup | 3 | — |
| Foundational | 11 | — |
| US1 — List | 6 | P1 |
| US2 — Waterfall | 5 | P1 |
| US3 — Span Detail | 4 | P2 |
| US4 — Filter | 4 | P2 |
| Polish | 7 | — |
| **Total** | **40** | |

---

## Notes

- `[P]` tasks = different files, no dependencies on incomplete work
- Each user story is independently completable and testable
- Stop at any checkpoint to validate the story independently
- All file paths follow the plan.md file tree structure
- `src/shared/schemas/runhistory.ts` already exists — tasks reference it but do not recreate it
