# Changelog

All notable project changes for **Floating Notes (`FloatNote`)** are documented in this file.

## Unreleased

### Added
- `docs/about_project.md` covering problem statement, solution, tech stack, architecture diagram, storage schema, and folder tree.
- `docs/backlog.md` documenting SRS checklist, module backlog, and Sprint 1 to 6 feature tracking (`[x]` / `[ ]`).
- `docs/ChangeLog.md` tracking project history across sprints and fixes.
- `docs/codebase_map.md` providing a complete codebase map (file tree, Mermaid dependency graphs, module/symbol contracts, call chains, known quirks, and extension points).
- `AGENTS.md` enforcing post-change documentation updates, codebase map regeneration, verification checks, and natural 2 to 5 word GitHub commits without AI prefixes or colons.

## 2026-06-30 to 2026-07-01 - Floating Window, Rename, Undo & Auth Stabilization

### Added
- Inline note renaming (`Pencil` button, Enter/Escape/Blur save) and delete confirmation (`Trash2`) in `src/components/Sidebar.tsx`.
- Undo (`Undo2`) and Redo (`Redo2`) buttons in `src/components/Editor.tsx` toolbar and `src/app/floating/page.tsx` toolbar.
- `searchQuery` and `setSearchQuery` state actions in `src/store/useNoteStore.ts`.
- `src/components/FloatingPopup.tsx` draggable/resizable in-app popup component (standalone, not currently mounted).
- `src/lib/auth.ts` exporting shared `getAuthOptions()` for server routes.

### Updated
- `src/app/floating/page.tsx` streamlined with `Underline` TipTap extension, synchronous initial `noteId` read, debounced `localStorage` persistence, `storage` event listener, `800ms` sync polling, and `300ms` `ON TOP` pin focus loop.
- `src/components/FloatingDock.tsx` simplified to toggle popup open/close via `openPopupWindow` / `closeFloatingWindow` and poll `floatingWindowRef.current?.closed`.
- `src/app/api/auth/[...nextauth]/route.ts`, `src/lib/db/mongodb.ts`, `src/lib/db/mongodbClient.ts`, and `src/app/api/notes/route.ts` updated for lazy adapter/DB initialization and runtime safety.

## 2026-06-25 - Sprints 2 to 5 Initial Build

### Added
- **Sprint 2 (`e758076` - `07d04e0`):** Initial Next.js 16 + Tailwind v4 scaffold, Zustand `useNoteStore`, TipTap `Editor`, `Sidebar`, MongoDB `dbConnect` / `getClientPromise`, Mongoose `User` and `Note` models, NextAuth base config, hydration mismatch fix, and `mongodb` `^6.10.0` downgrade.
- **Sprint 3 (`43ccf27`):** `FloatingDock`, `src/lib/floating.ts`, and `/floating` popup window route (`src/app/floating/page.tsx`).
- **Sprint 4 (`d0926dd`):** Authenticated `/api/notes` CRUD route, `src/lib/migrate.ts` cloud sync helpers, `src/lib/exporter.ts` (`.md`, `.txt`, `.html` export), and `src/components/AuthProvider.tsx`.
- **Sprint 5 (`4644294` - `114fe6b`):** `src/components/ThemeProvider.tsx` with Dark/Light CSS variables in `src/app/globals.css`, `public/manifest.json` PWA manifest, `/api/register` + `CredentialsProvider` email login/registration, floating toolbar + pin toggle, and updated `README.md`.
