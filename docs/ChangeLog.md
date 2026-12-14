# Changelog

All notable project changes for **Floating Notes (`FloatNote`)** are documented in this file.

## Unreleased

### Added
- **Zero-Password Keyword Workspaces:** Added `src/lib/keyword.ts`, `src/lib/keyword-server.ts`, `POST`/`DELETE /api/keyword/session`, and `GET`/`POST`/`PUT`/`DELETE /api/keyword/notes` so users can enter a keyword and immediately sync everyday notes across devices without signup, accompanied by explicit privacy warnings recommending Email or Google auth for sensitive notes.
- **True Always-On-Top Document PiP Engine:** Added `openDocumentPiPWindow()` in `src/lib/floating.ts` and `src/components/FloatingPiPContent.tsx` using React `createPortal` to render a live OS-level always-on-top TipTap editor window in Chromium browsers, plus `BroadcastChannel` sync.
- **Mobile Floating Mini-Pad:** Added `src/components/FloatingMiniPad.tsx` providing a touch-friendly draggable, collapsible, and corner-resizable floating note overlay on mobile and popup-blocked browsers.
- **3-Mode Access Modal & Workspace Sync:** Added `src/components/WorkspaceModal.tsx`, `src/components/WorkspaceCoordinator.tsx`, `src/lib/workspaceActions.ts`, `src/lib/note-mapper.ts`, and `src/lib/noteColors.ts` for automatic cloud CRUD, local-to-cloud merge, Keyword/Email/Google switching, and clean sign-out isolation.
- **Verification & Env Template:** Added `src/lib/core.test.ts` (`npm test` via `node --test`) and `.env.example` (`!.env.example` in `.gitignore`).

### Changed
- **Full Responsive UI/UX Redesign:** Redesigned `src/app/globals.css`, `src/app/page.tsx`, `src/components/Sidebar.tsx`, `src/components/Editor.tsx`, `src/components/FloatingDock.tsx`, and `README.md` with balanced Light/Dark CSS variables, mobile slide-over sidebar drawer (`100dvh`), live note/tag search, pin-to-top, note color accents, tags bar, scrollable formatting toolbar (with `Underline`), welcome screen, and word/character count footer.
- **Schemas & Auth Hardening:** Updated `src/models/Note.ts` (`ownerType`, `keywordHash`, `isPinned`) and `src/models/User.ts` (`password` optional field, lowercase trimmed `email`), deduplicated `getAuthOptions()` into `src/lib/auth.ts`, updated `src/app/api/auth/[...nextauth]/route.ts` to avoid top-level `await`, and updated `src/app/api/notes/route.ts` & `src/app/api/register/route.ts` for bulk import and safe partial updates.
- **Store & Floating Popup Fixes:** Updated `src/store/useNoteStore.ts` with `partialize` (excluding ephemeral `floatingWindowOpen` from `localStorage`), fixed `/floating/page.tsx` refresh 404 (`replaceState('/float')` removed) and dual-theme support, and fixed HTML entity decoding and line-break preservation in `src/lib/exporter.ts`.

### Removed
- `src/components/FloatingPopup.tsx` (replaced by `FloatingPiPContent.tsx` and `FloatingMiniPad.tsx`).

## 2026-12-14 - Documentation & Agent Rules Setup

### Added
- `docs/about_project.md`, `docs/backlog.md`, `docs/ChangeLog.md`, `docs/codebase_map.md`, and `AGENTS.md`.

## 2026-06-30 to 2026-07-01 - Floating Window, Rename, Undo & Auth Stabilization

### Added
- Inline note renaming and delete confirmation in `src/components/Sidebar.tsx`.
- Undo/Redo buttons in `src/components/Editor.tsx` and `src/app/floating/page.tsx`.
- `searchQuery` state in `src/store/useNoteStore.ts` and `src/lib/auth.ts`.

## 2026-06-25 - Sprints 2 to 5 Initial Build

### Added
- Initial Next.js 16 + TipTap + Zustand + MongoDB/NextAuth app, `/api/notes`, `/api/register`, exporter, dual theme setup, and `public/manifest.json`.
