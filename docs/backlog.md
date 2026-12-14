# Floating Notes - Product Backlog, SRS & Sprint Tracker

**Status Legend:** `[x]` Done | `[ ]` Not yet done

## Section 1: Core Requirements Summary (SRS Checklist)

1. **Local-First Note Management (`src/store/useNoteStore.ts`, `src/components/Sidebar.tsx`):**
   - Users shall create, select, inline-rename, and delete notes without signing in.
   - Notes shall persist locally in browser `localStorage` under `floating-notes-storage`.
   - Users shall be able to filter/search notes from the sidebar.
2. **Rich-Text Editing & Formatting (`src/components/Editor.tsx`, `src/app/floating/page.tsx`):**
   - Users shall edit notes using TipTap with Bold, Italic, Headings (H1/H2), Bullet/Ordered Lists, Blockquotes, Code Blocks, and Undo/Redo (plus Underline in the floating view).
   - Edits shall auto-save with debouncing without a manual Save button.
3. **Floating Pop-Out Window & Sync (`src/components/FloatingDock.tsx`, `src/lib/floating.ts`, `src/app/floating/page.tsx`):**
   - Users shall undock the active note into a separate popup window (`popup=1`) and dock/close it back.
   - Users shall toggle an always-on-top focus pin (`ON TOP`) in the popup window.
   - Content edits shall synchronize between the main editor and floating popup via `localStorage`.
4. **Authentication & Cloud Sync (`src/app/api/register/route.ts`, `src/app/api/auth/[...nextauth]/route.ts`, `src/app/api/notes/route.ts`, `src/lib/migrate.ts`):**
   - Users shall register and log in with Email + Password (`bcryptjs`) or Google OAuth via NextAuth.
   - Authenticated users shall migrate local notes to MongoDB and keep notes synced with cloud CRUD endpoints.
5. **Multi-Format Export (`src/lib/exporter.ts`):**
   - Users shall download the active note as Markdown (`.md`), Plain Text (`.txt`), or standalone HTML (`.html`).
6. **Theming & Installable PWA (`src/components/ThemeProvider.tsx`, `src/app/globals.css`, `public/manifest.json`):**
   - Users shall toggle between Dark mode (default) and Light mode with persisted theme state.
   - The app shall expose a valid PWA web manifest (`FloatNote`).
7. **Code Quality & Security (Non-Functional):**
   - API routes shall validate authentication via NextAuth `getServerSession`, hash passwords with `bcryptjs`, and pass ESLint + TypeScript checks cleanly.

## Section 2: Product Backlog

**Core App, State & Rich-Text Editor**
- [x] Next.js 16 App Router setup with TypeScript, Tailwind CSS v4, and Geist fonts (`src/app/layout.tsx`, `src/app/globals.css`)
- [x] Zustand store with `localStorage` persistence (`floating-notes-storage`) for notes CRUD and active note selection (`src/store/useNoteStore.ts`)
- [x] TipTap editor with `StarterKit`, `Placeholder`, formatting toolbar, Undo/Redo, and 1000ms auto-save (`src/components/Editor.tsx`)
- [x] Sidebar note list with New Note, inline title rename, delete confirmation, and active note indicator (`src/components/Sidebar.tsx`)
- [ ] Sidebar search input wired to `useNoteStore.searchQuery` / `setSearchQuery` (state exists in store, UI input not yet rendered)
- [ ] Tagging and note color picker UI wired to `Note.tags` and `Note.color`

**Floating Window Engine**
- [x] `FloatingDock` undock/dock toggle button and popup closed-state polling (`src/components/FloatingDock.tsx`)
- [x] `openPopupWindow()` and `closeFloatingWindow()` utilities (`src/lib/floating.ts`)
- [x] Minimal `/floating` popup page with TipTap toolbar (`Underline` included), bidirectional `localStorage` sync, and `ON TOP` focus pin toggle (`src/app/floating/page.tsx`)
- [ ] Document Picture-in-Picture (PiP) API progressive enhancement or removal/integration of unused `FloatingPopup.tsx` modal
- [ ] Fix `/floating` URL rewrite (`history.replaceState(..., '/float')`) so reloading the popup window does not 404

**Authentication, Database & Cloud Sync**
- [x] MongoDB Mongoose (`src/lib/db/mongodb.ts`) and MongoClient (`src/lib/db/mongodbClient.ts`) connection helpers
- [x] Mongoose `User` (`src/models/User.ts`) and `Note` (`src/models/Note.ts`) schemas
- [x] NextAuth v4 API route with `GoogleProvider`, `CredentialsProvider`, `MongoDBAdapter`, and JWT session callback (`src/app/api/auth/[...nextauth]/route.ts`, `src/lib/auth.ts`)
- [x] Email/Password registration endpoint with `bcryptjs` hashing (`src/app/api/register/route.ts`) and Sidebar login/register form (`src/components/Sidebar.tsx`)
- [x] Authenticated `/api/notes` `GET`, `POST`, `PUT`, `DELETE` endpoints (`src/app/api/notes/route.ts`)
- [x] Client cloud helper functions (`migrateLocalToCloud`, `fetchCloudNotes`, `syncNoteToCloud`, `deleteCloudNote`) in `src/lib/migrate.ts`
- [ ] Consolidate duplicate `getAuthOptions()` in `src/lib/auth.ts` and `src/app/api/auth/[...nextauth]/route.ts` and add `password` field to `UserSchema`
- [ ] Wire `fetchCloudNotes`, `syncNoteToCloud`, and `deleteCloudNote` into `Sidebar` / `Editor` / `useNoteStore` for live cloud-backed editing and post-migration store refresh
- [ ] Add Google Sign-In button inside `Sidebar.tsx` auth modal (provider is configured in backend, no UI trigger currently rendered)

**Export, Theme, PWA & Hardening**
- [x] Client-side Markdown, Plain Text, and HTML export (`src/lib/exporter.ts`)
- [x] Dark/Light theme toggle via `next-themes` and CSS variables (`src/components/ThemeProvider.tsx`, `src/app/globals.css`)
- [x] PWA manifest (`public/manifest.json`) and sitemap (`src/app/sitemap.ts`)
- [ ] Fix HTML entity decode replacements in `src/lib/exporter.ts` (`htmlToMarkdown`) and replace hardcoded dark classes in `src/components/Editor.tsx` with theme CSS variables
- [ ] Add `.env.example`, API input validation, rate limiting, and automated test suite

## Section 3: Sprint-Wise Feature Tracker

### Sprint 1 - Project Initialization & Database Foundation `[x]`
- [x] Initialize Next.js 16 App Router + TypeScript + Tailwind CSS v4 configuration
- [x] Set up MongoDB connection helpers (`src/lib/db/mongodb.ts`, `src/lib/db/mongodbClient.ts`)
- [x] Define `User` (`src/models/User.ts`) and `Note` (`src/models/Note.ts`) Mongoose models and NextAuth session type augmentation (`src/types/next-auth.d.ts`)

### Sprint 2 - Rich-Text Editor, Zustand Store & Sidebar `[x]`
- [x] Build `useNoteStore` with Zustand `persist` (`floating-notes-storage`)
- [x] Build `Sidebar` note creation and note selection list
- [x] Build `Editor` with TipTap `StarterKit` + `Placeholder` and fix SSR hydration mismatch

### Sprint 3 - Floating Dock Engine & Pop-Out Window `[x]`
- [x] Build `FloatingDock` button and `openPopupWindow` / `closeFloatingWindow` helpers (`src/lib/floating.ts`)
- [x] Create `/floating` route (`src/app/floating/page.tsx`) with minimal chrome and bidirectional `localStorage` sync

### Sprint 4 - Cloud Sync, Exporter & Auth `[x]`
- [x] Implement `/api/notes` (`GET`, `POST`, `PUT`, `DELETE`) protected by `getServerSession`
- [x] Implement `src/lib/migrate.ts` (`migrateLocalToCloud`, `fetchCloudNotes`, `syncNoteToCloud`, `deleteCloudNote`)
- [x] Implement `src/lib/exporter.ts` for `.md`, `.txt`, and `.html` downloads
- [x] Wrap app in `AuthProvider` (`SessionProvider`)

### Sprint 5 - Dual Themes, PWA, Toolbar Polish & Email Auth `[x]`
- [x] Add `ThemeProvider` (`next-themes`) and Light/Dark CSS variable palette (`src/app/globals.css`)
- [x] Add PWA `public/manifest.json` and metadata linking in `src/app/layout.tsx`
- [x] Add formatting toolbar with Undo/Redo in `Editor.tsx` and slim formatting toolbar + Pin (`ON TOP`) in `src/app/floating/page.tsx`
- [x] Add `/api/register` endpoint and Sidebar Login/Register form with `CredentialsProvider`
- [x] Add inline note rename (`Pencil`) and delete confirmation (`Trash2`) in `Sidebar.tsx`

### Sprint 6 - Search UI, Live Cloud Sync & Stabilization `[ ]`
- [ ] Add sidebar search input wired to `searchQuery` / `setSearchQuery`
- [ ] Connect `fetchCloudNotes`, `syncNoteToCloud`, and `deleteCloudNote` so cloud notes stay synchronized on load/edit/delete (not only manual one-way migration)
- [ ] Deduplicate `getAuthOptions()` between `src/lib/auth.ts` and `src/app/api/auth/[...nextauth]/route.ts`, and guard `PUT /api/notes` partial field updates
- [ ] Fix `htmlToMarkdown` entity decoding in `src/lib/exporter.ts`, Light mode contrast in `Editor.tsx`, and `/floating` `replaceState` reload behavior
- [ ] Add Google OAuth button in `Sidebar.tsx`, remove/integrate unused `FloatingPopup.tsx`, and add `.env.example` + automated tests
