# Changelog

All notable project changes for **Floating Notes (`FloatNote`)** are documented in this file.

## Unreleased

### Changed
- **Unified Single `Float` Button & Layer Card Styling in PiP:** Removed the extra second `Card` button in `FloatingDock.tsx` so there is one clean `Float` (`Layers` icon) / `Dock` button. Applied the exact `FloatingMiniPad` Layer Card design (`34px` `bg-sidebar` header with grip icon, color dot, editable title, `Aa` collapsed toolbar toggle, Copy `.md`, `X`, and `bg-card` body) to `FloatingPiPContent.tsx` and `src/app/floating/page.tsx`, and upgraded `copyStylesToWindow()` in `src/lib/floating.ts` to clone exact `<link>`/`<style>` nodes and `body.className` into Document PiP windows.

## 2026-12-15 - Seamless Guest Sync, Live Floating Sync & Clean UI (`ab08986`)

### Changed
- **Seamless Guest Temporary Notes (Zero Time-Bomb UI):** Removed separate `Temp 6m` workspace tab, red countdown badges (`TempCountdown.tsx`), and `#temp` tags. Unauthenticated users simply click **New Note**, and `workspaceActions.ts` + `WorkspaceCoordinator.tsx` silently persist & merge notes via `localStorage` + background IP-scoped `/api/temp/notes` across reloads and tabs, keeping `WorkspaceModal.tsx` focused on the 3 clean access options (**Keyword**, **Email**, **Google**).
- **Live Bidirectional Floating Sync:** Updated `Editor.tsx`, `FloatingPiPContent.tsx`, `FloatingMiniPad.tsx`, `src/app/floating/page.tsx`, and `workspaceActions.ts` so Zustand updates immediately (`0ms`) and focus guards check `document.hasFocus()` + `mainEditorWrapRef` / `padWrapperRef` with TipTap `{ emitUpdate: false }`, keeping main and floating notes synced live on every keystroke.
- **Slimmer FIFA-Style Floating UI + Bezelless Card Option:** Updated `openDocumentPiPWindow()` (`disallowReturnToOpener: true`, `340x240`), stripped bulky stacked headers and footers from `FloatingPiPContent.tsx` and `/floating/page.tsx` down to a single 30px strip with collapsed-by-default `Aa` toolbar, and added a desktop `Card` toggle in `FloatingDock.tsx` for 100% bezelless in-app floating via `FloatingMiniPad.tsx`.

### Removed
- `src/components/TempCountdown.tsx` (countdown UI removed in favor of silent background retention).

## 2026-12-15 - Temporary IP Backend, Image Paste, Markdown & LaTeX (`c37893f`)

### Added
- `src/lib/temp-server.ts` and `/api/temp/notes` (`GET`/`POST`/`PUT`/`DELETE`) with MongoDB TTL index (`expiresAt`) and local in-memory fallback.
- `src/lib/imageHelper.ts` (canvas compression + `Ctrl+V` / drag-drop image paste), `src/lib/markdownHelper.ts` (smart `.md` paste, import, raw `MD` toggle), `src/lib/mathExtension.tsx` (KaTeX `$...$` & `$$...$$` nodes), `src/lib/editorExtensions.ts`, and `src/components/FloatingToolbar.tsx`.

## 2026-12-14 - Redesign, Keyword Spaces & Document PiP Engine (`ebaddef`)

### Added
- Zero-password Keyword workspaces (`/api/keyword/session`, `/api/keyword/notes`, `keyword.ts`, `keyword-server.ts`), Document PiP (`FloatingPiPContent.tsx`), Mobile Mini-Pad (`FloatingMiniPad.tsx`), `WorkspaceModal.tsx`, `WorkspaceCoordinator.tsx`, `workspaceActions.ts`, `core.test.ts`, and `.env.example`.
- `docs/about_project.md`, `docs/backlog.md`, `docs/ChangeLog.md`, `docs/codebase_map.md`, and `AGENTS.md`.

### Changed
- Full responsive redesign (`globals.css`, `Sidebar.tsx`, `Editor.tsx`, `FloatingDock.tsx`, `page.tsx`), unified `src/lib/auth.ts` with `resolveAuthSecret()`, fixed `/floating` refresh 404, and fixed `exporter.ts` entity decoding.

### Removed
- `src/components/FloatingPopup.tsx`.

## 2026-06-25 to 2026-07-01 - Initial Prototype Sprints 2 to 5

### Added
- Initial Next.js 16 + TipTap + Zustand + MongoDB/NextAuth app, `/api/notes`, `/api/register`, exporter, dual theme setup, and `public/manifest.json`.
