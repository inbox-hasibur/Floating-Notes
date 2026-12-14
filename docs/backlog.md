# Floating Notes - Product Backlog, SRS & Sprint Tracker

**Status Legend:** `[x]` Done | `[ ]` Not yet done

## Section 1: Core Requirements Summary (SRS Checklist)

1. **Always-On-Top Floating Experience (FIFA Score Widget Inspiration):**
   - Desktop Chromium users shall float any note in a true OS-level Always-on-Top window (`Document Picture-in-Picture`) that stays above all applications, supports dragging/resizing, and edits live (`src/components/FloatingDock.tsx`, `src/components/FloatingPiPContent.tsx`).
   - Non-PiP desktop browsers shall fall back seamlessly to a standalone `/floating` popup window synced via `BroadcastChannel` + `localStorage`.
   - Mobile users shall have an in-viewport draggable, collapsible, corner-resizable floating mini-pad (`src/components/FloatingMiniPad.tsx`).
2. **Zero-Password Keyword Spaces & Private Accounts (`WorkspaceModal.tsx`):**
   - Users shall enter any unique keyword and press Enter to immediately open/create an unpassworded cloud note space (`POST /api/keyword/session`, `/api/keyword/notes`).
   - The UI shall clearly advise users that Keyword mode is not password-protected (best for everyday non-sensitive notes) and suggest Email or Google sign-in for sensitive notes.
   - Users shall also have full private **Email + Password** (`/api/register` + `CredentialsProvider`) and **Google OAuth** (`GoogleProvider`) authentication, plus offline **Local Scratchpad** mode with one-click local-note merge.
3. **Automatic Cloud Sync & Organization (`workspaceActions.ts`, `useNoteStore.ts`):**
   - Creating, editing, renaming, pinning, coloring, tagging, and deleting notes shall automatically sync to MongoDB in both `keyword` and `account` modes while updating UI instantaneously.
   - Users shall filter notes live via Sidebar search across title, plain-text content, and tags.
4. **Full Responsive Redesign & Dual Themes (`globals.css`, `Sidebar.tsx`, `Editor.tsx`):**
   - Mobile drawer navigation (`md:hidden` slide-over), `100dvh` viewport sizing, horizontally scrollable toolbar, and balanced Light & Dark color tokens across all views.
5. **Multi-Format Export & Quality Gates (`exporter.ts`, `core.test.ts`):**
   - Users shall export notes to `.md`, `.txt`, and `.html` with accurate HTML entity decoding and line-break preservation.
   - Codebase shall pass unit tests (`npm test`), TypeScript (`tsc --noEmit`), ESLint (`npm run lint`), and Next.js production build (`npm run build`).

## Section 2: Product Backlog

**Access Modes, Auth & Cloud Backend**
- [x] Keyword normalization, validation, strength estimator, and generator (`src/lib/keyword.ts`) + SHA-256 cookie/header resolver (`src/lib/keyword-server.ts`)
- [x] Keyword workspace session API (`POST`/`DELETE /api/keyword/session`) and CRUD API (`/api/keyword/notes`)
- [x] Unified Mongoose `Note` schema supporting `ownerType: 'user' | 'keyword'`, `keywordHash`, and `isPinned` (`src/models/Note.ts`)
- [x] Deduplicated `getAuthOptions()` in `src/lib/auth.ts` with dynamic NextAuth handler (`src/app/api/auth/[...nextauth]/route.ts`) and conditional Google OAuth detection
- [x] Email validation & normalized lowercase storage in `/api/register` and `CredentialsProvider`
- [x] Unified `src/lib/workspaceActions.ts` + `WorkspaceCoordinator.tsx` for automatic cloud CRUD, local-to-cloud merge, and clean disconnect
- [ ] Optional per-note password lock or client-side E2E encryption toggle for power users inside private accounts

**True Floating Engine**
- [x] Document Picture-in-Picture (`openDocumentPiPWindow`) with full stylesheet/theme injection and React `createPortal` (`FloatingPiPContent.tsx`)
- [x] Desktop popup fallback (`/floating`) fixed (removed `/float` 404 rewrite) + `BroadcastChannel` sync + cloud sync support
- [x] Mobile touch-friendly draggable/resizable/collapsible `FloatingMiniPad.tsx`

**UI/UX Redesign, Editor & Export**
- [x] Balanced Light & Dark CSS variables in `src/app/globals.css` (removed hardcoded dark hex overrides in `Editor.tsx`)
- [x] Responsive mobile Sidebar drawer + search input + pin/color/tag card metadata (`src/components/Sidebar.tsx`)
- [x] 3-tab `WorkspaceModal.tsx` (Keyword with privacy advisory, Email Login/Register, Google OAuth)
- [x] Calm redesigned `Editor.tsx` with welcome screen, title editing, tag pills, color picker, pin toggle, scrollable toolbar (including `Underline`), and live word/character counter
- [x] Fixed `htmlToMarkdown` entity decoding and `htmlToPlainText` newline handling in `src/lib/exporter.ts`
- [x] `.env.example`, unit test suite (`src/lib/core.test.ts`), and clean `npm test` / `tsc` / `eslint` / `next build` passes

**Future Enhancements**
- [ ] Keyboard shortcut palette (`Ctrl+K` quick switcher / search focus)
- [ ] Drag-and-drop note ordering or folder/collection grouping
- [ ] Offline IndexedDB queue for automatic retry of cloud edits made while temporarily offline

## Section 3: Sprint-Wise Feature Tracker

### Sprints 1 to 5 - Original Prototype Baseline `[x]`
- [x] Next.js 16 App Router scaffold, MongoDB Mongoose/Client connectors, Zustand `useNoteStore`, TipTap editor, initial `/floating` popup, `/api/notes`, `/api/register`, exporter, and PWA manifest.

### Sprint 6 - Keyword Workspaces, Auth Deduplication & Cloud Sync Engine `[x]`
- [x] Built `src/lib/keyword.ts`, `src/lib/keyword-server.ts`, `src/lib/note-mapper.ts`, `/api/keyword/session`, and `/api/keyword/notes`.
- [x] Extended `Note` and `User` schemas (`ownerType`, `keywordHash`, `isPinned`, `password` optional field) while preserving backward compatibility with existing user notes.
- [x] Consolidated NextAuth config in `src/lib/auth.ts`, removed top-level `await` from `[...nextauth]/route.ts`, and hardened partial `PUT /api/notes` updates.
- [x] Created `src/lib/workspaceActions.ts`, `src/components/WorkspaceCoordinator.tsx`, and partialized Zustand persistence (`floating-notes-storage`).

### Sprint 7 - Always-On-Top Document PiP, Popup & Mobile Floating Engine `[x]`
- [x] Added `openDocumentPiPWindow()` with style/theme cloning and React `createPortal` (`FloatingPiPContent.tsx`).
- [x] Added `BroadcastChannel` real-time cross-window sync (`src/lib/floating.ts`) and fixed `/floating/page.tsx` refresh 404 + dual-theme styling.
- [x] Built touch-friendly draggable/resizable/collapsible `FloatingMiniPad.tsx` for mobile/fallback viewports and replaced unmounted `FloatingPopup.tsx`.

### Sprint 8 - Full Responsive UI/UX Redesign & Export Fixes `[x]`
- [x] Redesigned `globals.css`, `Sidebar.tsx`, `Editor.tsx`, and `WorkspaceModal.tsx` with 3-mode access UI, privacy advisory, live search, tags, colors, pinning, mobile drawer, and scrollable toolbar.
- [x] Fixed HTML entity decoding and plain-text line breaks in `src/lib/exporter.ts`.

### Sprint 9 - Automated Tests, Build Verification & Docs Sync `[x]`
- [x] Added `.env.example`, updated `.gitignore`, and created `src/lib/core.test.ts` (`npm test` passing 7/7 tests).
- [x] Verified `npx.cmd tsc --noEmit`, `npm.cmd run lint`, and `npm.cmd run build` pass with zero errors or warnings.
