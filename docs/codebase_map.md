# Floating Notes (`FloatNote`) - Codebase Map & Technical Reference

This document is the single-file technical reference for **Floating Notes**. Providing this file alone to a developer or AI assistant exposes the full directory layout, module dependencies, client/server logic, storage contracts, data flows, and exact extension points needed to diagnose bugs or implement new features.

---

## 1. Project File Tree

```text
Floating-Notes/
├── .env.example                               # Template for MONGODB_URI, NEXTAUTH_SECRET, NEXTAUTH_URL, GOOGLE_ID, GOOGLE_SECRET
├── .gitignore                                 # Ignores node_modules/, .next/, out/, build/, .env* (except !.env.example), .vercel
├── AGENTS.md                                  # Mandatory post-change docs sync, codebase map update, verification & commit rules
├── eslint.config.mjs                          # ESLint 9 flat config using eslint-config-next (core-web-vitals + typescript)
├── next.config.ts                             # Default NextConfig placeholder
├── package.json                               # Scripts (dev, build, start, lint, test) & deps (Next 16.2.9, React 19.2.4, TipTap, Zustand, NextAuth, Mongoose)
├── package-lock.json                          # NPM lockfile
├── postcss.config.mjs                         # PostCSS config enabling @tailwindcss/postcss v4
├── README.md                                  # Product overview, feature summary, and env setup
├── tsconfig.json                              # Strict TS config with @/* -> ./src/* and allowImportingTsExtensions: true
│
├── docs/
│   ├── about_project.md                       # Problem, solution, tech stack, architecture & DB overview
│   ├── backlog.md                             # SRS requirements checklist, module backlog & Sprint 1-9 tracker
│   ├── ChangeLog.md                           # Chronological changelog across sprints
│   └── codebase_map.md                        # This file (auto-regenerated after code/schema/route changes)
│
├── public/
│   ├── manifest.json                          # PWA manifest ("Floating Notes", short_name "FloatNote", start_url "/", display "standalone")
│   └── *.svg                                  # Static SVG assets
│
└── src/
    ├── app/
    │   ├── api/
    │   │   ├── auth/[...nextauth]/route.ts    # NextAuth v4 dynamic GET/POST handler delegating to src/lib/auth.ts
    │   │   ├── keyword/
    │   │   │   ├── notes/route.ts             # GET/POST/PUT/DELETE notes in active Keyword space (cookie or header auth)
    │   │   │   └── session/route.ts           # POST (enter keyword space + set HttpOnly cookie) / DELETE (clear cookie)
    │   │   ├── notes/route.ts                 # Authenticated GET/POST/PUT/DELETE cloud notes CRUD via Mongoose Note model
    │   │   └── register/route.ts              # POST email/password registration inserting bcrypt-hashed user into MongoDB `users`
    │   ├── floating/
    │   │   └── page.tsx                       # Desktop popup fallback editor (/floating?noteId=...&title=...)
    │   ├── favicon.ico                        # App & PWA favicon
    │   ├── globals.css                        # Tailwind v4 import, Light/Dark CSS tokens, .no-scrollbar, .ProseMirror typography
    │   ├── layout.tsx                         # Root server layout: Geist fonts, metadata, manifest, ThemeProvider -> AuthProvider
    │   ├── page.tsx                           # Home ("/") shell: WorkspaceCoordinator + Sidebar + Editor + WorkspaceModal + FloatingMiniPad
    │   └── sitemap.ts                         # Next.js MetadataRoute.Sitemap returning https://floatingnotes.app
    │
    ├── components/
    │   ├── AuthProvider.tsx                   # Client NextAuth <SessionProvider refetchInterval={300}> wrapper
    │   ├── Editor.tsx                         # Main writing canvas: header actions, color/pin/tags, scrollable toolbar, TipTap, welcome screen
    │   ├── FloatingDock.tsx                   # Adaptive Float/Dock button: Document PiP portal -> Popup fallback -> Mobile Mini-Pad
    │   ├── FloatingMiniPad.tsx                # Touch-friendly draggable, collapsible, corner-resizable in-viewport overlay for mobile/fallback
    │   ├── FloatingPiPContent.tsx             # Live TipTap + title + ON TOP badge rendered inside Document PiP via React createPortal
    │   ├── Sidebar.tsx                        # Responsive drawer/rail: workspace pill, New Note, cloud refresh, live search, pin/rename/delete
    │   ├── ThemeProvider.tsx                  # Client next-themes provider (attribute="class", defaultTheme="dark", enableSystem=false)
    │   ├── WorkspaceCoordinator.tsx           # Auto-hydrates Account or Keyword workspace on mount / session changes
    │   └── WorkspaceModal.tsx                 # 3-tab Access modal: Keyword (No Password + privacy advisory), Email Login/Register, Google OAuth
    │
    ├── lib/
    │   ├── auth.ts                            # Server getAuthOptions() + isGoogleAuthEnabled() (MongoDBAdapter + Google + Credentials + JWT)
    │   ├── core.test.ts                       # Node built-in test suite (keyword, exporter, note-mapper, useNoteStore)
    │   ├── db/
    │   │   ├── mongodb.ts                     # Cached Mongoose connection helper dbConnect() using process.env.MONGODB_URI
    │   │   └── mongodbClient.ts               # Cached MongoClient promise helper getClientPromise() for adapter & raw auth queries
    │   ├── exporter.ts                        # Client/isomorphic helpers: exportAsMarkdown, exportAsPlainText, exportAsHtml, htmlToMarkdown, htmlToPlainText
    │   ├── floating.ts                        # Document PiP launcher, popup fallback, BroadcastChannel sync helpers, viewport checks
    │   ├── keyword.ts                         # Isomorphic keyword normalization, validation, strength scoring & random generator
    │   ├── keyword-server.ts                  # Server SHA-256 keyword hashing & request cookie/header extractor
    │   ├── migrate.ts                         # Client cloud REST wrappers for Account (/api/notes) & Keyword (/api/keyword/*) workspaces
    │   ├── note-mapper.ts                     # Shared server note serializer, ObjectId validator & partial update patch builder
    │   ├── noteColors.ts                      # Shared 6-color note accent palette & hex lookup helper
    │   └── workspaceActions.ts                # Unified imperative store+cloud actions (create, debounced save, delete, connect, disconnect)
    │
    ├── models/
    │   ├── Note.ts                            # Mongoose Note schema (title, content, ownerType, userId, keywordHash, tags, color, isPinned)
    │   └── User.ts                            # Mongoose User schema (name, email unique/lowercase, password select:false, image, emailVerified)
    │
    ├── store/
    │   └── useNoteStore.ts                    # Zustand partialized store ("floating-notes-storage"): notes[], activeNoteId, searchQuery, workspaceMode, activeKeyword
    │
    └── types/
        └── next-auth.d.ts                     # TypeScript augmentation adding `id: string` to `next-auth` Session['user']
```

---

## 2. Tech Stack, Runtime & Environment Variables

| Item | Details |
|---|---|
| **Framework & UI** | Next.js `16.2.9` (App Router), React `19.2.4`, TypeScript `^5`, Tailwind CSS `^4` (`@tailwindcss/postcss`), `lucide-react` `^1.21.0`, `next-themes` `^0.4.6` |
| **Editor** | TipTap `^3.27.1` (`@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-placeholder`, `@tiptap/extension-underline`; `color`/`highlight`/`text-style` packages exist in `package.json` but unused) |
| **State & Sync** | Zustand `^5.0.14` (`persist` with `partialize` -> `'floating-notes-storage'`), `BroadcastChannel` (`'floatnote-sync'`), debounced `900ms` cloud `PUT`/`POST` |
| **Auth & DB** | `next-auth` `^4.24.14`, `@auth/mongodb-adapter` `^3.11.2`, `bcryptjs` `^3.0.3`, `mongodb` `^6.10.0`, `mongoose` `^9.7.2` |
| **Env Vars** | `MONGODB_URI`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, optional `GOOGLE_ID` & `GOOGLE_SECRET` (see `.env.example`) |
| **Verification** | `npm.cmd test` (`node --test src/lib/core.test.ts`), `npx.cmd tsc --noEmit`, `npm.cmd run lint`, `npm.cmd run build` |

---

## 3. Visual Architecture & Dependency Graphs

### 3.1 Full-Stack Architecture & Workspace Isolation

```mermaid
flowchart TD
    BrowserMain["Main Workspace (src/app/page.tsx)"]
    PiPWindow["Document PiP Window\n(createPortal -> FloatingPiPContent)"]
    PopupWindow["Desktop Popup Fallback\n(/floating -> src/app/floating/page.tsx)"]
    MobileOverlay["Mobile Mini-Pad\n(FloatingMiniPad.tsx)"]
    LocalStore["localStorage\nkey: 'floating-notes-storage'"]
    BChannel["BroadcastChannel\n'floatnote-sync'"]

    subgraph ClientCore["Client State & Actions"]
        Store["useNoteStore\n(src/store/useNoteStore.ts)"]
        Actions["workspaceActions.ts\n(create/update/delete/connect)"]
        Migrate["src/lib/migrate.ts"]
        FloatLib["src/lib/floating.ts"]
        Exporter["src/lib/exporter.ts"]
    end

    subgraph KeywordApi["Keyword Space API (No Password)"]
        KwSession["/api/keyword/session\nPOST & DELETE (HttpOnly cookie)"]
        KwNotes["/api/keyword/notes\nGET, POST, PUT, DELETE"]
        KwServer["src/lib/keyword-server.ts\nSHA-256 keywordHash"]
    end

    subgraph AccountApi["Private Account API (Email & Google)"]
        RegisterApi["/api/register\nPOST (bcryptjs)"]
        AuthApi["/api/auth/[...nextauth]\nGET & POST"]
        NotesApi["/api/notes\nGET, POST, PUT, DELETE"]
        AuthLib["src/lib/auth.ts"]
    end

    subgraph DataLayer["Shared Persistence Layer"]
        Mapper["src/lib/note-mapper.ts"]
        MongooseConn["src/lib/db/mongodb.ts"]
        MongoClient["src/lib/db/mongodbClient.ts"]
        NoteModel["src/models/Note.ts"]
        UserModel["src/models/User.ts"]
        MongoDB[("MongoDB\nusers & notes")]
    end

    BrowserMain --> Store
    BrowserMain --> Actions
    BrowserMain --> Exporter
    BrowserMain --> FloatLib
    FloatLib --> PiPWindow
    FloatLib --> PopupWindow
    BrowserMain --> MobileOverlay

    PiPWindow --> Actions
    MobileOverlay --> Actions
    PopupWindow <--> LocalStore
    PopupWindow <--> BChannel
    BrowserMain <--> BChannel
    Store <--> LocalStore

    Actions --> Migrate
    Migrate --> KwSession
    Migrate --> KwNotes
    Migrate --> NotesApi

    KwSession --> KwServer
    KwNotes --> KwServer
    KwNotes --> Mapper
    KwNotes --> MongooseConn
    KwNotes --> NoteModel

    AuthApi --> AuthLib
    AuthLib --> MongoClient
    RegisterApi --> MongoClient
    NotesApi --> AuthLib
    NotesApi --> Mapper
    NotesApi --> MongooseConn
    NotesApi --> NoteModel

    MongooseConn --> MongoDB
    MongoClient --> MongoDB
    NoteModel -. "ref: User" .-> UserModel
```

### 3.2 Frontend Component & Modal Wiring

```mermaid
flowchart LR
    Layout["layout.tsx\nThemeProvider + AuthProvider"] --> Home["page.tsx"]
    Home --> Coord["WorkspaceCoordinator.tsx"]
    Home --> Sidebar["Sidebar.tsx"]
    Home --> Editor["Editor.tsx"]
    Home --> Modal["WorkspaceModal.tsx"]
    Home --> MiniPad["FloatingMiniPad.tsx"]

    Editor --> Dock["FloatingDock.tsx"]
    Dock --> PiP["FloatingPiPContent.tsx\n(via createPortal)"]
    Dock --> MiniPad

    Coord --> Actions["workspaceActions.ts"]
    Sidebar --> Actions
    Editor --> Actions
    Modal --> Actions
    PiP --> Actions
    MiniPad --> Actions

    Modal --> KeywordLib["src/lib/keyword.ts"]
    Sidebar --> Colors["src/lib/noteColors.ts"]
    Editor --> Colors
    Editor --> Exporter["src/lib/exporter.ts"]
```

---

## 4. Module & File-to-File Dependency Matrix

### 4.1 Frontend & Client Modules

| File | Imports From | Browser / Package APIs | Consumed By |
|---|---|---|---|
| `src/app/layout.tsx` | `AuthProvider`, `ThemeProvider`, `globals.css` | `next/font/google` (`Geist`, `Geist_Mono`) | Next.js App Router |
| `src/app/page.tsx` | `WorkspaceCoordinator`, `Sidebar`, `Editor`, `WorkspaceModal`, `FloatingMiniPad` | None (Server Component) | `/` route |
| `src/components/WorkspaceCoordinator.tsx` | `useNoteStore`, `workspaceActions` | `next-auth/react` (`useSession`), `sessionStorage` | `src/app/page.tsx` |
| `src/components/WorkspaceModal.tsx` | `useNoteStore`, `keyword`, `workspaceActions` | `next-auth/react` (`getProviders`, `signIn`, `signOut`, `useSession`), `fetch('/api/register')` | `src/app/page.tsx` |
| `src/components/Sidebar.tsx` | `useNoteStore`, `exporter` (`htmlToPlainText`), `noteColors`, `workspaceActions` | `next-auth/react`, `next-themes`, `lucide-react`, `confirm` | `src/app/page.tsx` |
| `src/components/Editor.tsx` | `useNoteStore`, `noteColors`, `exporter`, `floating`, `workspaceActions`, `FloatingDock` | `@tiptap/react`, `StarterKit`, `Placeholder`, `Underline`, `localStorage` | `src/app/page.tsx` |
| `src/components/FloatingDock.tsx` | `useNoteStore`, `floating`, `FloatingPiPContent` | `react-dom` (`createPortal`), `useSyncExternalStore`, `Window.closed` | `src/components/Editor.tsx` |
| `src/components/FloatingPiPContent.tsx` | `useNoteStore`, `workspaceActions` | `@tiptap/react`, `StarterKit`, `Placeholder`, `Underline` | `FloatingDock.tsx` (in PiP window) |
| `src/components/FloatingMiniPad.tsx` | `useNoteStore`, `workspaceActions` | `@tiptap/react`, `PointerEvent` drag & corner resize | `src/app/page.tsx` |
| `src/app/floating/page.tsx` | `floating` (`broadcastSyncEvent`, `subscribeSyncEvents`), `migrate` (`updateCloudNote`) | `@tiptap/react`, `localStorage`, `BroadcastChannel`, `window.focus` | `/floating` popup window |
| `src/store/useNoteStore.ts` | None | `zustand`, `zustand/middleware` (`persist` + `partialize`) | All UI components & `workspaceActions` |
| `src/lib/workspaceActions.ts` | `useNoteStore`, `migrate` | Debounced `setTimeout` timers per note ID | All UI components |
| `src/lib/migrate.ts` | `useNoteStore` (types) | `fetch` (`/api/notes`, `/api/keyword/*`), `localStorage` | `workspaceActions.ts`, `floating/page.tsx` |
| `src/lib/floating.ts` | None | `documentPictureInPicture`, `window.open`, `BroadcastChannel`, `document.styleSheets` | `FloatingDock`, `Editor`, `floating/page` |
| `src/lib/exporter.ts` | None | `Blob`, `URL.createObjectURL`, `document.createElement` (client download only) | `Editor`, `Sidebar`, `core.test.ts` |
| `src/lib/keyword.ts` | None | Pure TypeScript string/regex helpers | `WorkspaceModal`, `keyword-server.ts`, `core.test.ts` |

### 4.2 Backend APIs, Database & Models

| File | Imports From | External Packages | Consumed By |
|---|---|---|---|
| `src/lib/db/mongodb.ts` | None | `mongoose` | `/api/notes`, `/api/keyword/*` |
| `src/lib/db/mongodbClient.ts` | None | `mongodb` (`MongoClient`) | `src/lib/auth.ts`, `/api/register` |
| `src/models/User.ts` | None | `mongoose` | Schema definition for `users` |
| `src/models/Note.ts` | None | `mongoose` | `/api/notes`, `/api/keyword/*` |
| `src/lib/keyword-server.ts` | `keyword.ts` | Node `crypto` (`sha256`) | `/api/keyword/session`, `/api/keyword/notes` |
| `src/lib/note-mapper.ts` | None | `mongoose` (`Types.ObjectId.isValid`) | `/api/notes`, `/api/keyword/notes`, `core.test.ts` |
| `src/lib/auth.ts` | `mongodbClient` (dynamic import) | `next-auth`, `GoogleProvider`, `CredentialsProvider`, `@auth/mongodb-adapter`, `bcryptjs` | `/api/auth/[...nextauth]`, `/api/notes` |
| `src/app/api/auth/[...nextauth]/route.ts` | `src/lib/auth.ts` | `next-auth`, `next/server` | NextAuth endpoints `/api/auth/*` |
| `src/app/api/register/route.ts` | `mongodbClient` | `next/server`, `bcryptjs` | `WorkspaceModal.tsx` |
| `src/app/api/keyword/session/route.ts` | `mongodb`, `Note`, `keyword`, `keyword-server` | `next/server` | `src/lib/migrate.ts` |
| `src/app/api/keyword/notes/route.ts` | `mongodb`, `Note`, `keyword-server`, `note-mapper` | `next/server` | `src/lib/migrate.ts` |
| `src/app/api/notes/route.ts` | `auth`, `mongodb`, `Note`, `note-mapper` | `next/server`, `next-auth` (`getServerSession`) | `src/lib/migrate.ts` |

---

## 5. Module & Code-Level Logic Breakdown

### 5.1 State & Sync Layer (`useNoteStore.ts`, `workspaceActions.ts`, `migrate.ts`)
- **`Note` Interface (`src/store/useNoteStore.ts`):**
  `{ id: string; title: string; content: string; tags: string[]; color: NoteColor; isPinned: boolean; updatedAt: number }`
  where `NoteColor` is `'default' | 'blue' | 'emerald' | 'amber' | 'rose' | 'violet'`.
- **Persisted State (`partialize`):** Only `notes`, `activeNoteId`, `searchQuery`, `workspaceMode` (`'local' | 'keyword' | 'account'`), and `activeKeyword` are saved to `localStorage['floating-notes-storage']`. Ephemeral flags (`floatingWindowOpen`, `mobileFloatingOpen`, `mobileSidebarOpen`, `workspaceModalOpen`, `syncStatus`, `syncError`) are NOT persisted.
- **`isMongoId(id)`:** Tests `/^[a-f0-9]{24}$/i`. Temp offline IDs use `local-<timestamp>-<rand>`.
- **`workspaceActions.ts`:**
  - `createAndSyncNote(initial?)`: Immediately adds note locally via `addNote()`, then calls `createCloudNote()` if in `keyword` or `account` mode and swaps the temp ID cleanly via `replaceNote(tempId, serverNote)` (preserving any text typed while the `POST` was in flight).
  - `updateAndSyncNote(id, updates, immediate = false)`: Updates Zustand immediately, then debounces (`900ms`, or `0ms` when `immediate=true`) a `PUT` (or `POST` if `id` is still a temp ID) to the active cloud endpoint.
  - `deleteAndSyncNote(id)`: Removes locally immediately and executes `DELETE` on cloud when `isMongoId(id)`.
  - `connectKeywordWorkspace(keyword, mergeLocal)`: Calls `POST /api/keyword/session`, optionally bulk-pushes local notes via `pushLocalNotesToWorkspace()`, fetches sorted keyword notes, sets `workspaceMode: 'keyword'`.
  - `connectAccountWorkspace(mergeLocal)`: Clears keyword cookie via `DELETE /api/keyword/session`, optionally bulk-pushes local notes to `/api/notes`, fetches user notes, sets `workspaceMode: 'account'`.
  - `disconnectToLocalWorkspace(clearVisibleNotes = true)`: Clears keyword cookie, resets `workspaceMode: 'local'`, clears notes in `localStorage` so private/keyword notes aren't left behind on a shared device.

### 5.2 Keyword Utilities & APIs (`keyword.ts`, `keyword-server.ts`, `/api/keyword/*`)
- **`src/lib/keyword.ts`:**
  - `normalizeKeyword(raw)`: trims, lowercases, collapses multi-spaces.
  - `validateKeyword(raw)`: enforces length `3..64`.
  - `assessKeywordStrength(raw)`: returns `'weak' | 'fair' | 'strong'` + guidance hint (checks `COMMON_WEAK_KEYWORDS` and length/digits).
  - `generateKeywordSuggestion()`: produces `<adj>-<noun>-<100..999>`.
- **`src/lib/keyword-server.ts`:**
  - `hashKeyword(normalized)`: SHA-256 of `floatnote:kw:v1:${normalized}`.
  - `resolveKeywordFromRequest(request)`: checks `x-floatnote-keyword` header (URL-decoded) or `floatnote_keyword` cookie, validates, and returns `{ ok, normalized, keywordHash }`.
- **`/api/keyword/session`:** `POST` sets `HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000` cookie `floatnote_keyword` and returns `{ ok, keyword, noteCount }`. `DELETE` expires cookie.
- **`/api/keyword/notes`:** Full `GET`/`POST` (single or `body.notes[]` bulk)/`PUT`/`DELETE` scoped strictly to `{ ownerType: 'keyword', keywordHash }`.

### 5.3 Auth & Private Notes APIs (`auth.ts`, `/api/register`, `/api/notes`)
- **`src/lib/auth.ts`:**
  - `isGoogleAuthEnabled()`: true when `GOOGLE_ID` & `GOOGLE_SECRET` exist.
  - `getAuthOptions()`: builds `NextAuthOptions` once with `MongoDBAdapter(getClientPromise())`, `CredentialsProvider` (lowercase email + `bcrypt.compare` guarding `typeof user.password === 'string'`), conditional `GoogleProvider`, JWT session strategy, `resolveAuthSecret()` (uses `NEXTAUTH_SECRET` / `AUTH_SECRET` or ephemeral per-process CSPRNG secret when unset locally), and `session.user.id = token.sub`.
- **`/api/auth/[...nextauth]/route.ts`:** Dynamic App Router handler `(req, context) => NextAuth(req, context, await getAuthOptions())` (no top-level `await`).
- **`/api/register/route.ts`:** Validates email format + `password.length >= 6`, stores lowercase unique `email` + `bcrypt.hash(password, 10)` in `users`.
- **`/api/notes/route.ts`:** Requires `getServerSession(await getAuthOptions())`. Queries `{ userId: session.user.id, ownerType: { $ne: 'keyword' } }` (preserves compatibility with legacy notes lacking `ownerType`), sorted `{ isPinned: -1, updatedAt: -1 }`. Uses `buildNotePatch` (`src/lib/note-mapper.ts`) so `PUT` only updates explicitly provided fields.

### 5.4 Floating Engine (`floating.ts`, `FloatingDock.tsx`, `FloatingPiPContent.tsx`, `FloatingMiniPad.tsx`, `floating/page.tsx`)
- **`FloatingDock.tsx`:**
  1. Checks `isMobileViewport()` (`< 768px` or mobile UA) -> toggles `FloatingMiniPad` (`mobileFloatingOpen`).
  2. On desktop with `isDocumentPiPSupported()` -> calls `openDocumentPiPWindow({ width: 380, height: 340 })`, clones document stylesheets & `.dark` root class, and portals `<FloatingPiPContent />` into `pipWindow` via `createPortal`. Listens to `pagehide` to reset `floatingWindowOpen`.
  3. On non-PiP desktop browsers -> calls `openPopupWindow()` (`/floating?noteId=...&title=...`) and polls `popupRef.current?.closed` every `800ms`. If popup is blocked, falls back to `FloatingMiniPad`.
- **`FloatingPiPContent.tsx`:** Runs live inside the Document PiP window with editable title, `ON TOP` badge, `Dock` button, compact TipTap toolbar (`Bold`, `Italic`, `Underline`, `H1`, `H2`, `BulletList`, `OrderedList`, `Blockquote`, `CodeBlock`, `Undo`, `Redo`), and direct `updateAndSyncNote()` calls.
- **`src/app/floating/page.tsx`:** Standalone popup route reading `?noteId=...`, syncing via `BroadcastChannel('floatnote-sync')` + `localStorage` `storage` events + `800ms` fallback polling, calling `updateCloudNote()` directly when connected to a cloud workspace, and providing a `PINNED` focus-interval toggle.
- **`FloatingMiniPad.tsx`:** Draggable (`onPointerDown` header), corner-resizable (`onPointerDown` bottom-right handle), collapsible in-viewport floating note card with TipTap formatting.

### 5.5 UI Shell (`Sidebar.tsx`, `Editor.tsx`, `WorkspaceModal.tsx`, `WorkspaceCoordinator.tsx`, `globals.css`)
- **`WorkspaceCoordinator.tsx`:** Mounted once in `page.tsx`. Automatically loads `account` notes when NextAuth `status === 'authenticated'` (also checks `sessionStorage.floatnote_merge_after_oauth` after Google OAuth callback), clears stale account notes on sign-out, or refreshes persisted `keyword` space on page load.
- **`WorkspaceModal.tsx`:** 3-tab modal (`Keyword` with live strength + privacy advisory + suggestion button, `Email` Login/Register, `Google` OAuth checking `getProviders()`), plus optional "Bring my N local scratchpad notes" merge checkbox and active workspace Disconnect/Sign Out bar.
- **`Sidebar.tsx`:** Responsive mobile drawer (`-translate-x-full md:translate-x-0`), theme switcher (`next-themes` + `useSyncExternalStore` mount check), Workspace mode pill, `+ New Note`, cloud refresh button, live search (`title`, `htmlToPlainText(content)`, `tags`), pinned-first sorting, color dot, inline rename (`Pencil`), pin toggle, and delete confirmation.
- **`Editor.tsx`:** Welcome screen when no note active; sticky header (mobile `Menu` button, sync pill, Pin, 6-color picker, `.md`/`.txt`/`.html` Export menu, `FloatingDock`), horizontally scrollable toolbar (`overflow-x-auto no-scrollbar`), dismissible Keyword mode reminder strip, centered `760px` canvas (title input, tag editor, TipTap `EditorContent`), and word/character count footer.

---

## 6. End-to-End Execution Flows

### 6.1 Keyword Space Flow (Zero-Password)
```text
User opens WorkspaceModal -> types keyword -> presses Enter
  └─> connectKeywordWorkspace(keyword, mergeLocal)
        ├─> POST /api/keyword/session -> sets HttpOnly `floatnote_keyword` cookie + returns noteCount
        ├─> (optional) POST /api/keyword/notes { notes: localNotes[] }
        └─> GET /api/keyword/notes -> hydrate useNoteStore (workspaceMode='keyword', activeKeyword)
              └─> Subsequent edits/creates/deletes hit /api/keyword/notes automatically
```

### 6.2 Always-On-Top Document PiP Flow
```text
User clicks "Float On Top" in Editor header (FloatingDock.tsx)
  ├─> Desktop Chromium (PiP supported):
  │     openDocumentPiPWindow() -> clones CSS tokens + .dark class -> React createPortal(FloatingPiPContent)
  │     Edits call updateAndSyncNote() -> instant Zustand + debounced MongoDB sync
  ├─> Desktop Firefox/Safari (no PiP):
  │     openPopupWindow('/floating?noteId=...') -> syncs via BroadcastChannel + localStorage + updateCloudNote()
  └─> Mobile / Popup Blocked:
        Opens FloatingMiniPad draggable/resizable overlay inside viewport
```

---

## 7. Known Edge Cases & Quick Extension Guide

### 7.1 Edge Cases to Keep in Mind
- **Google OAuth requires env vars:** If `GOOGLE_ID` or `GOOGLE_SECRET` are unset, `WorkspaceModal` shows a configuration note instead of triggering a broken `/api/auth/signin/google` redirect.
- **Keyword space collision risk:** Keyword spaces are intentionally unpassworded; `assessKeywordStrength()` nudges users away from short/common words, and UI advisories warn against storing sensitive secrets in Keyword mode.
- **Offline fallback during cloud sync errors:** If MongoDB is unreachable, notes remain saved in `localStorage` and `syncStatus` displays `'error'` (`Saved locally`); clicking the Sidebar refresh button pushes any unsynced `local-*` notes once connectivity returns.
- **TipTap `immediatelyRender: false`:** All `useEditor` instances pass `immediatelyRender: false` to prevent Next.js SSR hydration mismatches.

### 7.2 Where to Implement Future Changes

| Target Feature | Exact File(s) to Update |
|---|---|
| Add new TipTap extension or toolbar button | Install/configure extension in `src/components/Editor.tsx`, `src/components/FloatingPiPContent.tsx`, and `src/app/floating/page.tsx`; style ProseMirror elements in `src/app/globals.css`. |
| Add a new note field (e.g., folder, archive) | Update `Note` interface in `src/store/useNoteStore.ts`, `NoteSchema` in `src/models/Note.ts`, `serializeNote` & `buildNotePatch` in `src/lib/note-mapper.ts`, and `workspaceActions.ts`. |
| Adjust Keyword rules or hashing | Validation/strength in `src/lib/keyword.ts`; SHA-256/cookie extraction in `src/lib/keyword-server.ts`. |
| Customize floating window size or PiP behavior | `src/lib/floating.ts`, `src/components/FloatingDock.tsx`, `src/components/FloatingPiPContent.tsx`, `src/components/FloatingMiniPad.tsx`. |
| Change theme colors or layout spacing | CSS tokens in `src/app/globals.css` and component classes in `Sidebar.tsx` / `Editor.tsx`. |
