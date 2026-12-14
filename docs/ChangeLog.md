# Changelog

All notable project changes for **Floating Notes (`FloatNote`)** are documented in this file.

## Unreleased

### Added
- **6-Minute IP Temporary Notes (Zero Keyword, Zero Login):** Added `src/lib/temp-server.ts`, `/api/temp/notes` (`GET`/`POST`/`PUT`/`DELETE`), `src/components/TempCountdown.tsx`, and MongoDB TTL indexing (`expiresAt`) in `src/models/Note.ts` (plus in-memory fallback when `MONGODB_URI` is unset locally) so users can keep ephemeral notes tied to their IP for 6 minutes before automatic expiration.
- **Image Paste, Drag/Drop & Compression:** Added `src/lib/imageHelper.ts` and `@tiptap/extension-image` inside `src/lib/editorExtensions.ts` so pasting screenshots (`Ctrl+V`), dropping image files, or picking files via `ImagePlus` compresses and embeds images inline across main and floating editors.
- **Enhanced Markdown (`.md`) Support:** Added `src/lib/markdownHelper.ts` (`looksLikeMarkdown`, `markdownToHtml`), raw `MD` toggle mode in `src/components/Editor.tsx`, `.md`/`.txt` file import & drop (`Sidebar.tsx` + `Editor.tsx`), Copy as Markdown buttons, and image/math serialization inside `src/lib/exporter.ts`.
- **LaTeX Math Support (`KaTeX`):** Added `src/lib/mathExtension.tsx` (`InlineMath` `$...$` and `BlockMath` `$$...$$` input rules + click-to-edit NodeViews) with `katex` CSS bundled in `src/app/layout.tsx` and `<base>` stylesheet cloning in `src/lib/floating.ts` for Document PiP windows.
- **Shared Floating Toolbar & Redesigned Floating Views:** Added `src/components/FloatingToolbar.tsx` and upgraded `FloatingPiPContent.tsx`, `src/app/floating/page.tsx`, and `FloatingMiniPad.tsx` with a 2px note accent stripe, collapsible toolbar for minimal viewing, note cycle arrows (`<`/`>`), inline title editing, Markdown copy, word count, and live temp countdown.

### Changed
- `src/store/useNoteStore.ts`, `src/lib/migrate.ts`, `src/lib/workspaceActions.ts`, `src/components/WorkspaceCoordinator.tsx`, and `src/components/WorkspaceModal.tsx` updated to support `'temp'` workspace mode alongside `'local'`, `'keyword'`, and `'account'`.
- `src/lib/note-mapper.ts` updated to serialize optional `expiresAt` timestamps.
- `src/lib/core.test.ts` expanded to 8 unit tests covering Markdown/math round-trips and 6-minute IP temporary storage.

## 2026-12-14 - Redesign, Keyword Spaces & Document PiP Engine (`ebaddef`)

### Added
- Zero-password Keyword workspaces (`/api/keyword/session`, `/api/keyword/notes`, `keyword.ts`, `keyword-server.ts`), Document PiP (`FloatingPiPContent.tsx`), Mobile Mini-Pad (`FloatingMiniPad.tsx`), 3-tab `WorkspaceModal.tsx`, `WorkspaceCoordinator.tsx`, `workspaceActions.ts`, `core.test.ts`, and `.env.example`.
- `docs/about_project.md`, `docs/backlog.md`, `docs/ChangeLog.md`, `docs/codebase_map.md`, and `AGENTS.md`.

### Changed
- Full responsive redesign (`globals.css`, `Sidebar.tsx`, `Editor.tsx`, `FloatingDock.tsx`, `page.tsx`), unified `src/lib/auth.ts` with `resolveAuthSecret()`, fixed `/floating` refresh 404, and fixed `exporter.ts` entity decoding.

### Removed
- `src/components/FloatingPopup.tsx`.

## 2026-06-25 to 2026-07-01 - Initial Prototype Sprints 2 to 5

### Added
- Initial Next.js 16 + TipTap + Zustand + MongoDB/NextAuth app, `/api/notes`, `/api/register`, exporter, dual theme setup, and `public/manifest.json`.
