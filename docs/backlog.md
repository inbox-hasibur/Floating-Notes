# Floating Notes - Product Backlog, SRS & Sprint Tracker

**Status Legend:** `[x]` Done | `[ ]` Not yet done

## Section 1: Core Requirements Summary (SRS Checklist)

1. **Slim Always-On-Top Floating Widget & Bezelless Card (`FloatingDock.tsx`):**
   - Desktop Chromium users shall float any note in a clean OS-level Always-on-Top window (`Document Picture-in-Picture` with `disallowReturnToOpener: true`, 30px single-strip header, default collapsed `Aa` toolbar, note cycling, Copy `.md`).
   - Desktop users shall also have a 1-click **Bezelless Card** (`Card` button -> `FloatingMiniPad.tsx`) with zero browser `localhost` chrome inside the app, plus `/floating` popup fallback for non-PiP browsers and touch `FloatingMiniPad` on mobile.
   - Edits in any floating surface and the main editor shall synchronize live in real time (`0ms` Zustand update + `document.hasFocus()` / scoped ref focus guards + `emitUpdate: false`).
2. **Seamless Guest Temporary Notes + 3 Access Options (`WorkspaceModal.tsx`):**
   - Unauthenticated users clicking **New Note** shall write immediately without timers or extra setup; notes persist across reloads and tabs via `localStorage` + silent IP-scoped background sync (`/api/temp/notes`, 6-min TTL retention).
   - **3 Access Options:** **Keyword (No Password)** for everyday cross-device notes (with privacy warning), **Email + Password**, and **Google OAuth** for private notes, with optional merge of temporary notes.
3. **Advanced Rich Editor (Images, Markdown `.md`, LaTeX Math):**
   - Paste screenshots (`Ctrl+V`), drop images, or upload via `ImagePlus` with automatic canvas compression (`imageHelper.ts`).
   - Smart Markdown paste (`looksLikeMarkdown`), `.md` file import/drop, raw `MD` toggle, Copy `.md`, and `.md`/`.txt`/`.html` export (`markdownHelper.ts`, `exporter.ts`).
   - Inline (`$...$`) and block (`$$...$$`) LaTeX math rendered via KaTeX with click-to-edit NodeViews (`mathExtension.tsx`).
4. **Responsive Design & Quality Gates:**
   - Mobile drawer navigation, `100dvh` layout, horizontally scrollable toolbars, balanced Light/Dark themes, unit tests (`npm test`), TypeScript, ESLint, and production Next.js build.

## Section 2: Product Backlog

**Access Modes, Guest Persistence & Backend**
- [x] Silent IP-scoped temporary guest persistence (`/api/temp/notes`, `src/lib/temp-server.ts`, MongoDB TTL index + in-memory fallback) merged smoothly across reloads and tabs via `WorkspaceCoordinator.tsx`
- [x] Clean 3-tab `WorkspaceModal.tsx` (Keyword with privacy advisory, Email Login/Register, Google OAuth)
- [x] Keyword normalization, validation, strength estimator, and SHA-256 cookie/header resolver (`keyword.ts`, `keyword-server.ts`, `/api/keyword/*`)
- [x] Consolidated `getAuthOptions()` (`src/lib/auth.ts`) with ephemeral local secret guard, normalized email login/register, and conditional Google OAuth
- [x] Unified `workspaceActions.ts` for 0ms instant UI updates + 800ms debounced remote persistence
- [ ] Optional per-note password lock inside private accounts

**Slim Floating Engine & Live Sync**
- [x] Instant live bidirectional sync between `Editor.tsx`, `FloatingPiPContent.tsx`, `FloatingMiniPad.tsx`, and `/floating/page.tsx` using `document.hasFocus()` + `mainEditorWrapRef` + `{ emitUpdate: false }`
- [x] Ultra-slim 30px header in PiP (`disallowReturnToOpener: true`), collapsed `Aa` toolbar by default, and desktop `Card` toggle for 100% bezelless in-app floating
- [x] Document PiP `<base>` origin injection so KaTeX and Google fonts resolve cleanly inside `about:blank` PiP windows

**Advanced Editor (Image Paste, Markdown `.md`, LaTeX)**
- [x] Image paste (`Ctrl+V`), drag/drop, file upload, and client canvas compression (`imageHelper.ts` + `@tiptap/extension-image`)
- [x] Smart Markdown paste conversion, `.md` file import/drop, Raw `MD` mode toggle, and LaTeX/image-aware `.md` export (`markdownHelper.ts`, `exporter.ts`)
- [x] KaTeX `InlineMath` (`$...$`) and `BlockMath` (`$$...$$`) TipTap extensions with click-to-edit UI (`mathExtension.tsx`)
- [ ] Table extension and syntax-highlighted code blocks (Lowlight/Shiki)

**UI/UX, Tests & Verification**
- [x] Balanced Light & Dark tokens (`globals.css`), mobile drawer (`Sidebar.tsx`), and redesigned `Editor.tsx`
- [x] Unit test suite (`src/lib/core.test.ts`: 8/8 tests passing), `tsc --noEmit`, `eslint`, and `next build`
- [ ] Keyboard shortcut palette (`Ctrl+K`) and folder/collection grouping

## Section 3: Sprint-Wise Feature Tracker

### Sprints 1 to 5 - Original Prototype Baseline `[x]`
- [x] Next.js 16 App Router scaffold, MongoDB connectors, Zustand store, TipTap editor, initial `/floating` popup, `/api/notes`, `/api/register`, exporter, and PWA manifest.

### Sprint 6 - Keyword Workspaces, Auth Deduplication & Cloud Sync Engine `[x]`
- [x] Built `/api/keyword/session`, `/api/keyword/notes`, `keyword.ts`, `keyword-server.ts`, `note-mapper.ts`, `workspaceActions.ts`, and `WorkspaceCoordinator.tsx`.
- [x] Consolidated `src/lib/auth.ts` and hardened `PUT /api/notes` and `/api/register`.

### Sprint 7 - Always-On-Top Document PiP, Popup & Mobile Floating Engine `[x]`
- [x] Built Document PiP `createPortal` (`FloatingPiPContent.tsx`), `BroadcastChannel` sync, fixed `/floating`, and mobile `FloatingMiniPad.tsx`.

### Sprint 8 - Full Responsive UI/UX Redesign & Export Fixes `[x]`
- [x] Redesigned `globals.css`, `Sidebar.tsx`, `Editor.tsx`, and `WorkspaceModal.tsx`, and fixed HTML entity decoding & newline handling in `exporter.ts`.

### Sprint 9 - Automated Tests, Auth Secret Guard & Docs Sync `[x]`
- [x] Added `.env.example`, `core.test.ts`, and `resolveAuthSecret()` fallback in `src/lib/auth.ts`.

### Sprint 10 - Slim Floating Sync, Seamless IP Guest Notes, Image Paste, Markdown & LaTeX `[x]`
- [x] Built `/api/temp/notes` and `src/lib/temp-server.ts` integrated silently into default guest mode so reloads and new tabs retain temporary notes without countdown UI.
- [x] Built `imageHelper.ts`, `markdownHelper.ts`, and `mathExtension.tsx` (KaTeX `$...$` / `$$...$$`).
- [x] Fixed live bidirectional floating sync (`document.hasFocus()`, `mainEditorWrapRef`, `{ emitUpdate: false }`), streamlined PiP (`disallowReturnToOpener: true`, 30px strip, collapsed `Aa` toolbar), and added desktop `Card` toggle for bezelless in-app floating.
