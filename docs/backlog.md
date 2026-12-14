# Floating Notes - Product Backlog, SRS & Sprint Tracker

**Status Legend:** `[x]` Done | `[ ]` Not yet done

## Section 1: Core Requirements Summary (SRS Checklist)

1. **Redesigned Always-On-Top Floating Widget (FIFA Score Widget Inspiration):**
   - Desktop Chromium users shall float any note in a true OS-level Always-on-Top window (`Document Picture-in-Picture`) with 2px note color accent stripe, note cycling (`<`/`>`), inline title editing, collapsible toolbar for minimal viewing, Markdown copy, word count, and live temp countdown (`FloatingPiPContent.tsx`).
   - Non-PiP desktop browsers shall fall back cleanly to `/floating` popup window (`BroadcastChannel` + `localStorage`), and mobile screens shall use a draggable, collapsible, corner-resizable `FloatingMiniPad.tsx`.
2. **Four Workspace Access Modes (`WorkspaceModal.tsx`):**
   - **Temporary IP Space (6 min, No Keyword, No Login):** Notes tied to the caller's hashed IP (`ownerType: 'temp'`) shall expire and auto-delete after 6 minutes, with live countdown UI and instant `Clear Now` wipe (`/api/temp/notes`).
   - **Keyword Space (No Password):** Enter any unique keyword and press Enter for cross-device everyday notes, with strength feedback and privacy warnings.
   - **Email + Password & Google OAuth (Private):** Private protected MongoDB workspaces via NextAuth.
   - **Local Scratchpad (Offline):** Instant `localStorage` editing with optional merge into Temp, Keyword, or Account workspaces.
3. **Advanced Rich Editor (Images, Markdown `.md`, LaTeX Math):**
   - Users shall paste screenshots (`Ctrl+V`), drop images, or upload via `ImagePlus` with automatic canvas compression (`imageHelper.ts`).
   - Users shall paste Markdown (`looksLikeMarkdown` auto-conversion), drop/import `.md` files, toggle raw `MD` source editing, copy as `.md`, and export `.md`/`.txt`/`.html`.
   - Users shall write inline (`$...$`) and display (`$$...$$`) LaTeX math rendered via KaTeX with click-to-edit NodeViews (`mathExtension.tsx`).
4. **Responsive Design & Quality Gates:**
   - Mobile drawer navigation, `100dvh` layout, horizontally scrollable toolbars, balanced Light/Dark themes, unit tests (`npm test`), TypeScript, ESLint, and production Next.js build.

## Section 2: Product Backlog

**Access Modes, Auth & Temporary IP Backend**
- [x] IP-scoped 6-minute temporary notes (`/api/temp/notes`, `src/lib/temp-server.ts`, MongoDB TTL index + in-memory fallback when `MONGODB_URI` is unset)
- [x] Live `TempCountdown` badge & automatic client pruning on expiry (`src/components/TempCountdown.tsx`)
- [x] Keyword normalization, validation, strength estimator, and SHA-256 cookie/header resolver (`keyword.ts`, `keyword-server.ts`, `/api/keyword/*`)
- [x] Consolidated `getAuthOptions()` (`src/lib/auth.ts`) with ephemeral local secret guard, normalized email login/register, and conditional Google OAuth
- [x] Unified `workspaceActions.ts` + `WorkspaceCoordinator.tsx` for automatic CRUD sync, local merge, and clean disconnect
- [ ] Optional per-note password lock inside private accounts

**Redesigned Floating Engine**
- [x] Shared `FloatingToolbar.tsx` across `FloatingPiPContent.tsx`, `/floating/page.tsx`, and `FloatingMiniPad.tsx`
- [x] Document PiP `<base>` origin injection so KaTeX and Google fonts resolve cleanly inside `about:blank` PiP windows
- [x] FIFA-style minimal toggle (collapse toolbar), note cycle arrows, 2px color accent bar, copy `.md`, and live countdown in floating surfaces

**Advanced Editor (Image Paste, Markdown `.md`, LaTeX)**
- [x] Image paste (`Ctrl+V`), drag/drop, file upload, and client canvas compression (`imageHelper.ts` + `@tiptap/extension-image`)
- [x] Smart Markdown paste conversion, `.md` file import/drop, Raw `MD` mode toggle, and LaTeX/image-aware `.md` export (`markdownHelper.ts`, `exporter.ts`)
- [x] KaTeX `InlineMath` (`$...$`) and `BlockMath` (`$$...$$`) TipTap extensions with click-to-edit UI (`mathExtension.tsx`)
- [ ] Table extension and syntax-highlighted code blocks (Lowlight/Shiki)

**UI/UX, Tests & Verification**
- [x] Balanced Light & Dark tokens (`globals.css`), mobile drawer (`Sidebar.tsx`), 4-tab `WorkspaceModal.tsx`, and redesigned `Editor.tsx`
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

### Sprint 10 - Floating Redesign, 6-Min IP Temp Notes, Image Paste, Markdown & LaTeX `[x]`
- [x] Built `/api/temp/notes` and `src/lib/temp-server.ts` (6-minute IP-scoped TTL with MongoDB TTL index + in-memory fallback) and `TempCountdown.tsx`.
- [x] Built `imageHelper.ts` (paste/drop/upload compression), `markdownHelper.ts` (`.md` paste/import/raw toggle), and `mathExtension.tsx` (KaTeX `$...$` / `$$...$$` nodes).
- [x] Redesigned floating views (`FloatingToolbar.tsx`, `FloatingPiPContent.tsx`, `/floating/page.tsx`, `FloatingMiniPad.tsx`) with collapsible toolbar, note switching, 2px color bar, and `<base>` KaTeX font support.
