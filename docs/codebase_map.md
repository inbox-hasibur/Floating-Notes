# Floating Notes (`FloatNote`) - Codebase Map & Technical Reference

This document is the single-file technical reference for **Floating Notes**. Providing this file alone to a developer or AI assistant exposes the full directory layout, module dependencies, client/server logic, storage contracts, data flows, known issues, and exact extension points needed to diagnose bugs or implement new features.

---

## 1. Project File Tree

```text
Floating-Notes/
├── .gitignore                                 # Ignores node_modules/, .next/, out/, build/, .env*, .vercel, *.tsbuildinfo, next-env.d.ts
├── AGENTS.md                                  # Mandatory post-change docs sync, codebase map update, verification & commit rules
├── eslint.config.mjs                          # ESLint 9 flat config using eslint-config-next (core-web-vitals + typescript)
├── next.config.ts                             # Default NextConfig placeholder (no custom experimental or image overrides)
├── package.json                               # Scripts (dev, build, start, lint) & deps (Next 16.2.9, React 19.2.4, TipTap, Zustand, NextAuth, Mongoose)
├── package-lock.json                          # NPM lockfile
├── postcss.config.mjs                         # PostCSS config enabling @tailwindcss/postcss v4
├── README.md                                  # Product overview, feature summary, and tech stack
├── tsconfig.json                              # Strict TS config with path alias @/* -> ./src/*
│
├── docs/
│   ├── about_project.md                       # Problem, solution, tech stack, architecture & DB overview
│   ├── backlog.md                             # SRS requirements checklist, module backlog & Sprint 1-6 tracker
│   ├── ChangeLog.md                           # Chronological changelog across sprints
│   └── codebase_map.md                        # This file (auto-regenerated after code/schema/route changes)
│
├── public/
│   ├── manifest.json                          # PWA manifest ("Floating Notes", short_name "FloatNote", start_url "/", display "standalone")
│   ├── file.svg                               # Default template SVG asset
│   ├── globe.svg                              # Default template SVG asset
│   ├── next.svg                               # Default template SVG asset
│   ├── vercel.svg                             # Default template SVG asset
│   └── window.svg                             # Default template SVG asset
│
└── src/
    ├── app/
    │   ├── api/
    │   │   ├── auth/[...nextauth]/route.ts    # NextAuth v4 GET/POST handler (Google OAuth + Credentials + MongoDBAdapter + JWT)
    │   │   ├── notes/route.ts                 # Authenticated GET/POST/PUT/DELETE cloud notes CRUD via Mongoose Note model
    │   │   └── register/route.ts              # POST email/password registration inserting hashed user into MongoDB `users`
    │   ├── floating/
    │   │   └── page.tsx                       # Standalone pop-out floating window editor (/floating?noteId=...&title=...)
    │   ├── favicon.ico                        # App & PWA favicon
    │   ├── globals.css                        # Tailwind v4 import, .dark theme variant, CSS variables, .ProseMirror & popup styles
    │   ├── layout.tsx                         # Root server layout: Geist fonts, metadata, manifest, ThemeProvider -> AuthProvider
    │   ├── page.tsx                           # Home ("/") page shell rendering <Sidebar /> + <Editor />
    │   └── sitemap.ts                         # Next.js MetadataRoute.Sitemap returning https://floatingnotes.app
    │
    ├── components/
    │   ├── AuthProvider.tsx                   # Client NextAuth <SessionProvider refetchInterval={300}> wrapper
    │   ├── Editor.tsx                         # Main TipTap rich-text editor, toolbar, export dropdown & floating sync poller
    │   ├── FloatingDock.tsx                   # Header Float/Dock toggle button spawning & tracking window.open popup
    │   ├── FloatingPopup.tsx                  # Unmounted/legacy in-page draggable/resizable contentEditable popup modal
    │   ├── Sidebar.tsx                        # Left sidebar: theme toggle, New Note, Sync, note list (rename/delete), Email login/register
    │   └── ThemeProvider.tsx                  # Client next-themes provider (attribute="class", defaultTheme="dark", enableSystem=false)
    │
    ├── lib/
    │   ├── auth.ts                            # Server getAuthOptions() used by /api/notes for getServerSession
    │   ├── db/
    │   │   ├── mongodb.ts                     # Cached Mongoose connection helper dbConnect() using process.env.MONGODB_URI
    │   │   └── mongodbClient.ts               # Cached MongoClient promise helper getClientPromise() for adapter & raw auth queries
    │   ├── exporter.ts                        # Client-side Blob exporters: exportAsMarkdown, exportAsPlainText, exportAsHtml
    │   ├── floating.ts                        # Browser popup helpers: openPopupWindow() and closeFloatingWindow()
    │   └── migrate.ts                         # Client cloud helpers: migrateLocalToCloud, fetchCloudNotes, syncNoteToCloud, deleteCloudNote
    │
    ├── models/
    │   ├── Note.ts                            # Mongoose Note schema (title, content, userId ref User, tags[], color, timestamps)
    │   └── User.ts                            # Mongoose User schema (name, email unique, image, emailVerified, timestamps)
    │
    ├── store/
    │   └── useNoteStore.ts                    # Zustand persisted store ("floating-notes-storage"): notes[], activeNoteId, floatingWindowOpen, searchQuery
    │
    └── types/
        └── next-auth.d.ts                     # TypeScript augmentation adding `id: string` to `next-auth` Session['user']
```

---

## 2. Tech Stack, Runtime & Environment Variables

| Item | Details |
|---|---|
| **Framework & UI** | Next.js `16.2.9` (App Router), React `19.2.4`, TypeScript `^5`, Tailwind CSS `^4` (`@tailwindcss/postcss`), `lucide-react` `^1.21.0`, `next-themes` `^0.4.6` |
| **Editor** | TipTap `^3.27.1` (`@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-placeholder`, `@tiptap/extension-underline`; `@tiptap/extension-color`, `@tiptap/extension-highlight`, `@tiptap/extension-text-style` are in `package.json` but unused) |
| **State & Persistence** | Zustand `^5.0.14` (`persist` middleware storing JSON in `localStorage` under `'floating-notes-storage'`) |
| **Auth & DB** | `next-auth` `^4.24.14`, `@auth/mongodb-adapter` `^3.11.2`, `bcryptjs` `^3.0.3`, `mongodb` `^6.10.0`, `mongoose` `^9.7.2` (`nodemailer` `^7.0.13` in `package.json` is unused) |
| **Required Env Vars** | `MONGODB_URI` (MongoDB connection string), `NEXTAUTH_SECRET` (JWT signing secret in prod), `NEXTAUTH_URL` (canonical base URL), `GOOGLE_ID` & `GOOGLE_SECRET` (Google OAuth credentials) |
| **Path Alias** | `@/*` maps to `./src/*` (`tsconfig.json`) |

---

## 3. Visual Architecture & Dependency Graphs

### 3.1 Full-Stack Architecture & Data Flow

```mermaid
flowchart TD
    BrowserMain["Main Workspace (src/app/page.tsx)"]
    BrowserFloat["Floating Popup (/floating -> src/app/floating/page.tsx)"]
    LocalStore["Browser localStorage\nkey: 'floating-notes-storage'"]
    Download["Browser Blob Download\n(.md / .txt / .html)"]

    subgraph ClientModules["Client State & Utilities"]
        Store["Zustand useNoteStore\n(src/store/useNoteStore.ts)"]
        FloatLib["Floating Window Helper\n(src/lib/floating.ts)"]
        Exporter["Multi-Format Exporter\n(src/lib/exporter.ts)"]
        Migrate["Cloud Sync Client\n(src/lib/migrate.ts)"]
    end

    subgraph ApiRoutes["Next.js App Router API (src/app/api/*)"]
        AuthApi["/api/auth/[...nextauth]\nGET & POST"]
        RegisterApi["/api/register\nPOST"]
        NotesApi["/api/notes\nGET, POST, PUT, DELETE"]
    end

    subgraph ServerCore["Server Auth, DB & Models"]
        AuthLib["src/lib/auth.ts\ngetAuthOptions()"]
        MongoClient["src/lib/db/mongodbClient.ts\ngetClientPromise()"]
        MongooseConn["src/lib/db/mongodb.ts\ndbConnect()"]
        NoteModel["src/models/Note.ts"]
        UserModel["src/models/User.ts"]
    end

    MongoDB[("MongoDB Database\ncollections: users, notes, accounts/sessions")]

    BrowserMain --> Store
    BrowserMain --> FloatLib
    BrowserMain --> Exporter
    BrowserMain --> Migrate
    BrowserMain --> AuthApi
    BrowserMain --> RegisterApi

    FloatLib -- "window.open('/floating?noteId=...')" --> BrowserFloat
    Store <--> LocalStore
    BrowserFloat <-- "800ms poll + storage event + 500ms save" --> LocalStore
    Exporter --> Download

    Migrate --> NotesApi
    AuthApi --> MongoClient
    RegisterApi --> MongoClient
    NotesApi --> AuthLib
    NotesApi --> MongooseConn
    NotesApi --> NoteModel
    AuthLib --> MongoClient
    MongoClient --> MongoDB
    MongooseConn --> MongoDB
    NoteModel -. "ref: User" .-> UserModel
```

### 3.2 Frontend Component & State Wiring

```mermaid
flowchart LR
    Layout["src/app/layout.tsx\nThemeProvider + AuthProvider"] --> Home["src/app/page.tsx"]
    Home --> Sidebar["src/components/Sidebar.tsx"]
    Home --> Editor["src/components/Editor.tsx"]

    Editor --> Toolbar["EditorToolbar (internal)"]
    Editor --> FloatingDock["src/components/FloatingDock.tsx"]
    Editor --> Exporter["src/lib/exporter.ts"]

    Sidebar --> Store["src/store/useNoteStore.ts"]
    Sidebar --> Migrate["src/lib/migrate.ts"]
    Sidebar --> NextAuthReact["next-auth/react\nuseSession, signIn, signOut"]
    Sidebar --> NextThemes["next-themes\nuseTheme"]

    Editor --> Store
    FloatingDock --> Store
    FloatingDock --> FloatingLib["src/lib/floating.ts"]

    FloatingLib -. "spawns popup" .-> FloatingPage["src/app/floating/page.tsx\nFloatingToolbar + TipTap + Pin"]
    UnusedPopup["src/components/FloatingPopup.tsx\n(NOT MOUNTED)"] -. "reads/writes" .-> Store
```

---

## 4. Module & File-to-File Dependency Matrix

### 4.1 Frontend & Client Libraries

| File | Imports From | External / Browser APIs Used | Consumers |
|---|---|---|---|
| `src/app/layout.tsx` | `@/components/AuthProvider`, `@/components/ThemeProvider`, `./globals.css` | `next/font/google` (`Geist`, `Geist_Mono`) | Next.js root layout |
| `src/app/page.tsx` | `@/components/Sidebar`, `@/components/Editor` | None (Server Component) | `/` route |
| `src/components/ThemeProvider.tsx` | None (`'use client'`) | `next-themes` (`ThemeProvider`) | `src/app/layout.tsx` |
| `src/components/AuthProvider.tsx` | None (`'use client'`) | `next-auth/react` (`SessionProvider`) | `src/app/layout.tsx` |
| `src/components/Sidebar.tsx` | `@/store/useNoteStore`, `@/lib/migrate` | `next-auth/react`, `next-themes`, `lucide-react`, `fetch('/api/register')`, `window.confirm` | `src/app/page.tsx` |
| `src/components/Editor.tsx` | `@/store/useNoteStore`, `./FloatingDock`, `@/lib/exporter` | `@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-placeholder`, `lucide-react`, `localStorage` | `src/app/page.tsx` |
| `src/components/FloatingDock.tsx` | `@/store/useNoteStore`, `@/lib/floating` | `lucide-react`, `Window.closed` polling | `src/components/Editor.tsx` |
| `src/components/FloatingPopup.tsx` | `@/store/useNoteStore` | `lucide-react`, `localStorage` (`floating-popup-state`), `contentEditable` | **None (currently unmounted)** |
| `src/app/floating/page.tsx` | None (`'use client'`) | `@tiptap/react`, `StarterKit`, `Placeholder`, `Underline`, `localStorage`, `window.focus`, `history.replaceState` | Popup launched by `openPopupWindow()` |
| `src/store/useNoteStore.ts` | None | `zustand`, `zustand/middleware` (`persist` -> `localStorage`) | `Sidebar`, `Editor`, `FloatingDock`, `FloatingPopup`, `migrate.ts` |
| `src/lib/floating.ts` | None | `window.open`, `screen.width`, `screen.height`, `Window.close` | `FloatingDock.tsx` |
| `src/lib/exporter.ts` | None | `document.createElement`, `Blob`, `URL.createObjectURL` | `Editor.tsx` |
| `src/lib/migrate.ts` | `@/store/useNoteStore` (type `Note` only) | `localStorage`, `fetch('/api/notes')` | `Sidebar.tsx` (only `migrateLocalToCloud` is called) |

### 4.2 Backend APIs, Database & Models

| File | Imports From | External Packages Used | Consumers |
|---|---|---|---|
| `src/lib/db/mongodb.ts` | None | `mongoose` | `src/app/api/notes/route.ts` |
| `src/lib/db/mongodbClient.ts` | None | `mongodb` (`MongoClient`) | `src/lib/auth.ts`, `src/app/api/auth/[...nextauth]/route.ts`, `src/app/api/register/route.ts` |
| `src/models/User.ts` | None | `mongoose` | Not directly imported at runtime (collections accessed via `MongoClient` & `Note` ref) |
| `src/models/Note.ts` | None | `mongoose` | `src/app/api/notes/route.ts` |
| `src/lib/auth.ts` | `@/lib/db/mongodbClient` (dynamic import) | `next-auth`, `GoogleProvider`, `CredentialsProvider`, `@auth/mongodb-adapter`, `bcryptjs` | `src/app/api/notes/route.ts` |
| `src/app/api/auth/[...nextauth]/route.ts` | `@/lib/db/mongodbClient` | `next-auth`, `GoogleProvider`, `CredentialsProvider`, `@auth/mongodb-adapter`, `bcryptjs` | NextAuth endpoints `/api/auth/*` |
| `src/app/api/register/route.ts` | `@/lib/db/mongodbClient` | `next/server`, `bcryptjs` | `Sidebar.tsx` (`POST /api/register`) |
| `src/app/api/notes/route.ts` | `@/lib/auth`, `@/lib/db/mongodb`, `@/models/Note` | `next/server`, `next-auth` (`getServerSession`) | `src/lib/migrate.ts` |

---

## 5. Module & Code-Level Logic Breakdown

### 5.1 State Management: `src/store/useNoteStore.ts`
- **Interfaces:**
  - `Note`: `{ id: string; title: string; content: string; tags: string[]; color: string; updatedAt: number }`
  - `NoteState`: `{ notes, activeNoteId, floatingWindowOpen, searchQuery, addNote, updateNote, deleteNote, setActiveNoteId, setFloatingWindowOpen, setSearchQuery }`
- **Hook:** `useNoteStore = create<NoteState>()(persist(..., { name: 'floating-notes-storage' }))`
  - `addNote()`: Creates `{ id: Date.now().toString(), title: 'Note', content: '', tags: [], color: 'default', updatedAt: Date.now() }`, prepends to `notes`, and sets `activeNoteId` to the new ID.
  - `updateNote(id, updates)`: Maps over `notes`, merges `updates` and refreshes `updatedAt: Date.now()` for matching `id`.
  - `deleteNote(id)`: Filters `notes` to remove `id`; clears `activeNoteId` to `null` if deleted note was active.
  - `setActiveNoteId(id)`, `setFloatingWindowOpen(open)`, `setSearchQuery(query)`: Direct state setters.
- **Note on `persist` format:** Writes JSON `{ state: { notes, activeNoteId, floatingWindowOpen, searchQuery }, version: 0 }` under `localStorage` key `'floating-notes-storage'`. Both `src/app/floating/page.tsx` and `src/components/Editor.tsx` / `src/lib/migrate.ts` read/write `parsed.state.notes` directly from this raw key.

### 5.2 Root Layout, Styling & PWA: `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`
- **`src/app/layout.tsx`:**
  - Loads `Geist` (`--font-geist-sans`) and `Geist_Mono` (`--font-geist-mono`).
  - Declares `metadata` (`title: "Floating Notes"`, `manifest: "/manifest.json"`, `openGraph` & `twitter` tags pointing to `https://floatingnotes.app`).
  - Sets `suppressHydrationWarning` on `<html>` and `<body>` for `next-themes`.
  - Provider nesting: `<ThemeProvider><AuthProvider>{children}</AuthProvider></ThemeProvider>`.
- **`src/app/page.tsx`:** Server Component rendering `<div className="flex h-screen w-screen overflow-hidden">` with `<Sidebar />` and `<Editor />`.
- **`src/app/globals.css`:**
  - Imports Tailwind v4 (`@import "tailwindcss";`) and defines `@custom-variant dark (&:where(.dark, .dark *));`.
  - Defines Light tokens on `:root` (`--bg: #f8f9fa`, `--bg-sidebar: #ffffff`, `--accent: #4c6ef5`, etc.) and Dark tokens on `.dark` (`--bg: #15181c`, `--bg-sidebar: #1e2329`, `--accent: #3b82f6`, etc.).
  - Styles `.floating-overlay`, `.floating-popup`, `@keyframes fadeIn`/`scaleIn`, `.ProseMirror` typography (`h1`, `h2`, `h3`, `ul`, `ol`, `blockquote`, `pre`, `code`, `p`, empty placeholder pseudo-element), and custom scrollbars.
- **`src/components/ThemeProvider.tsx`:** Configures `NextThemesProvider` with `attribute="class"`, `defaultTheme="dark"`, `enableSystem={false}`.
- **`src/components/AuthProvider.tsx`:** Wraps `SessionProvider` with `refetchInterval={300}` (5 minutes).

### 5.3 Sidebar & Auth UI: `src/components/Sidebar.tsx`
- **Hooks:** `useNoteStore`, `useSession`/`signIn`/`signOut`, `useTheme`, local UI states (`syncing`, `syncMsg`, `showAuth`, `isRegister`, `email`, `password`, `name`, `error`, `editingTitleId`, `editTitle`, `editInputRef`).
- **Title Rename Flow:**
  - `startEditing(id, currentTitle)`: Opens inline `<input ref={editInputRef}>`; `useEffect` focuses & selects text.
  - `saveTitle()`: Saves trimmed title via `updateNote(editingTitleId, { title: editTitle.trim() })` on blur or `Enter`; `Escape` cancels.
- **Note Deletion:** Trash icon triggers `window.confirm('Delete this note?')` and calls `deleteNote(note.id)`.
- **Theme Toggle:** Switches `theme === 'dark' ? 'light' : 'dark'`.
- **Cloud Sync (`handleSync`):** Shown only when `status === 'authenticated'`. Calls `migrateLocalToCloud()` and sets transient `syncMsg` (`Merged N notes`, `All synced`, or `Sync failed`) for 3000ms.
- **Email Login/Register (`handleEmailAuth`):**
  - If `isRegister`: `POST /api/register` with `{ email, password, name }`. On `res.ok`, automatically calls `signIn('credentials', { email, password, redirect: false })`.
  - If login mode: calls `signIn('credentials', { email, password, redirect: false })`, displaying `'Invalid email or password'` on `res?.error`.
  - Note: Closes `showAuth` and clears form inputs unconditionally after `handleEmailAuth` finishes login branch (even if `res?.error` occurred in the `else` block).

### 5.4 Main Rich-Text Editor: `src/components/Editor.tsx`
- **`EditorToolbar({ editor })`:** Renders Bold, Italic, H1, H2, Bullet List, Ordered List, Blockquote, Code Block, Undo (`Undo2`), Redo (`Redo2`).
- **`Editor()`:**
  - Finds `activeNote = notes.find((n) => n.id === activeNoteId)`.
  - Initializes TipTap `useEditor` with `StarterKit` and `Placeholder` (`'Start typing your note here...'`).
  - **Debounced Save (`onUpdate`):** Clears `debounceTimerRef` and schedules `updateNote(activeNoteId, { content: html })` after `1000ms`.
  - **Note Switch Sync (`useEffect` on `[activeNoteId, editor]`):** Calls `editor.commands.setContent(activeNote.content)` when switching notes if editor HTML differs (or `''` if no active note).
  - **Floating Window Sync Poller (`useEffect` on `[activeNoteId, editor, floatingWindowOpen]`):** Every `800ms` while `floatingWindowOpen` is `true`, reads `localStorage.getItem('floating-notes-storage')`, looks up `activeNoteId`, and if `note?.content` differs from `editor.getHTML()` AND `.ProseMirror` is not focused (`!window.document.activeElement?.closest('.ProseMirror')`), pushes `note.content` into the TipTap editor.
  - **Header Controls:** Displays `activeNote?.title`, hover Export dropdown (`exportAsMarkdown`, `exportAsPlainText`, `exportAsHtml`), and `<FloatingDock />`.

### 5.5 Floating Dock & Popup Launcher: `src/components/FloatingDock.tsx` & `src/lib/floating.ts`
- **`src/lib/floating.ts`:**
  - `openPopupWindow(noteId, noteTitle, config = { width: 300, height: 180 })`: Computes bottom-right coordinates (`screen.width - width - 20`, `screen.height - height - 80`) and calls `window.open('/floating?noteId=' + noteId + '&title=' + encodeURIComponent(noteTitle), 'float-' + noteId, 'width=...,height=...,left=...,top=...,menubar=no,toolbar=no,location=no,status=no,resizable=yes,scrollbars=no,popup=1')`.
  - `closeFloatingWindow(win)`: Closes `win` if open (`win && !win.closed`).
- **`src/components/FloatingDock.tsx`:**
  - `handleFloat`: Closes existing `floatingWindowRef.current`, calls `openPopupWindow(activeNoteId, noteTitle)`, stores returned `Window` ref, sets `floatingWindowOpen(true)` and `isFloating(true)`.
  - `handleDock`: Closes popup window ref, sets `floatingWindowOpen(false)` and `isFloating(false)`.
  - Polls `floatingWindowRef.current?.closed` every `1000ms` so closing the popup from its own window updates `floatingWindowOpen` and resets the button back to `Float`.

### 5.6 Standalone Floating Window Route: `src/app/floating/page.tsx`
- **`FloatingToolbar({ editor })`:** Minimal dark toolbar with Bold, Italic, Underline, H1, H2, Bullet List, Ordered List, Blockquote, Code Block, Undo, Redo.
- **`getNoteFromStorage(noteId)`:** Reads `localStorage.getItem('floating-notes-storage')` and returns `{ title, content }` for matching `noteId`.
- **`FloatingPage()`:**
  - Reads `noteId` synchronously from `window.location.search` on client render and loads initial note via `getNoteFromStorage`.
  - Initializes TipTap `useEditor` with `StarterKit.configure({ heading: { levels: [1, 2] } })`, `Placeholder`, and `Underline`.
  - **Debounced Save (`onUpdate`):** After `500ms`, calls `saveContentToStorage(editor.getHTML())`, which reads `'floating-notes-storage'`, mutates `state.notes[idx].content` and `updatedAt`, and writes back to `localStorage`.
  - **Bidirectional Sync (`syncFromStorage`):** Updates `noteTitle` and calls `editor.commands.setContent(data.content)` only when `.ProseMirror` is not focused. Triggered on mount (via `30ms` `checkReady` poll), every `800ms` interval, and on `window` `'storage'` event for key `'floating-notes-storage'`.
  - **Always-On-Top Simulation (`isPinned`, default `true`):** Calls `window.focus()` every `300ms` and on `document` `'visibilitychange'` while `isPinned` is `true`. Toggled via the pin icon (`📌`) in the 30px header; `ON TOP` green badge renders when pinned.
  - **URL Rewrite:** Mount effect executes `window.history.replaceState(null, '', '/float')` and sets `document.title = 'FloatNote'`.

### 5.7 Unmounted In-Page Popup Component: `src/components/FloatingPopup.tsx`
- Renders a fixed `.floating-overlay` modal when `floatingWindowOpen && activeNote` are truthy, with custom mouse drag/resize (`'floating-popup-state'` in `localStorage`), `Escape` close, minimize toggle, and a plain `contentEditable` `div` syncing `innerHTML` + first-line auto-title back to `updateNote()` every `500ms`/`800ms`.
- Currently **not imported or rendered anywhere** (superseded by `/floating` popup window via `FloatingDock.tsx`), so `floatingWindowOpen: true` does not trigger this modal.

### 5.8 Export Utility: `src/lib/exporter.ts`
- `exportAsMarkdown(title, htmlContent)`: Converts TipTap HTML via `htmlToMarkdown()`, prepends `# ${title}\n\n`, downloads `${sanitizeFilename(title)}.md` (`text/markdown`).
- `exportAsPlainText(title, htmlContent)`: Extracts `textContent` via a detached `div` (`htmlToPlainText`), collapses whitespace (`/\s+/g` -> single space), prepends underlined title header, downloads `.txt` (`text/plain`).
- `exportAsHtml(title, htmlContent)`: Wraps body HTML in standalone styled HTML5 document (`wrapHtml`, escaping title via `escapeHtml`), downloads `.html` (`text/html`).
- `sanitizeFilename(name)`: Strips `[<>:"/\\|?*]`, replaces spaces with `_`, truncates to `100` chars, falls back to `'note'`.

### 5.9 Cloud Sync Helpers: `src/lib/migrate.ts`
- `migrateLocalToCloud()`:
  1. Reads `localStorage.getItem('floating-notes-storage')`.
  2. If `localNotes.length === 0`, calls and returns `fetchCloudNotes()`.
  3. Sends parallel `POST /api/notes` requests for every local note (`title || 'Untitled Note'`, `content || ''`, `tags: []`, `color: 'default'`).
  4. Clears `parsed.state.notes = []` and `parsed.state.activeNoteId = null` in `localStorage`.
  5. Calls and returns `fetchCloudNotes()`.
- `fetchCloudNotes()`: `GET /api/notes` -> returns `data.notes || []`.
- `syncNoteToCloud({ id, title, content })`: `PUT /api/notes` -> returns `res.ok` (currently unused by UI).
- `deleteCloudNote(id)`: `DELETE /api/notes?id=${id}` -> returns `res.ok` (currently unused by UI).

### 5.10 Database Connectors, Models & Auth Options
- **`src/lib/db/mongodb.ts`:** Exports `dbConnect()`. Uses module-level `cached = { conn, promise }` around `mongoose.connect(MONGODB_URI, { bufferCommands: false })`. Throws if `MONGODB_URI` is missing.
- **`src/lib/db/mongodbClient.ts`:** Exports `getClientPromise()`. Lazily instantiates `new MongoClient(uri)` (reusing `globalThis._mongoClientPromise` in `development`) and throws if `MONGODB_URI` is unset.
- **`src/models/User.ts`:** Mongoose `UserSchema` (`name`, `email` unique, `image`, `emailVerified`, `timestamps: true`). Note: `password` is not declared on this schema because `/api/register` and `CredentialsProvider` write/read `db.collection('users')` directly via `MongoClient`.
- **`src/models/Note.ts`:** Mongoose `NoteSchema` (`title` required default `'Untitled'`, `content` default `''`, `userId` ObjectId ref `'User'` required, `tags` `[String]` default `[]`, `color` default `'default'`, `timestamps: true`).
- **`src/types/next-auth.d.ts`:** Augments `Session['user']` with `id: string`.
- **`src/lib/auth.ts`:** Exports `async getAuthOptions()` configuring `MongoDBAdapter(getClientPromise())`, `GoogleProvider` (`GOOGLE_ID`, `GOOGLE_SECRET`), `CredentialsProvider` (`bcrypt.compare` against `users` collection), `session: { strategy: 'jwt' }`, and `callbacks.session` copying `token.sub` -> `session.user.id`.

### 5.11 API Route Handlers (`src/app/api/*`)
- **`src/app/api/auth/[...nextauth]/route.ts`:** Defines its own local `getAdapter()`, `buildAuthOptions()`, `getAuthOptions()`, creates `const handler = NextAuth(await getAuthOptions())`, and exports `{ handler as GET, handler as POST }`.
- **`src/app/api/register/route.ts` (`POST`):**
  - Input JSON: `{ email, password, name }`. Returns `400` if `email` or `password` missing, or if `email` already exists in `users` collection.
  - Hashes password via `bcrypt.hash(password, 10)` and inserts `{ email, password: hashedPassword, name: name || email.split('@')[0] }`. Returns `{ success: true, userId }`.
- **`src/app/api/notes/route.ts` (`GET`, `POST`, `PUT`, `DELETE`):**
  - All methods call `getServerSession(await getAuthOptions())` (imported from `@/lib/auth`) and return `401` if `!session?.user?.id`, then `await dbConnect()`.
  - `GET`: `Note.find({ userId: session.user.id }).sort({ updatedAt: -1 }).lean()` -> `{ notes }`.
  - `POST`: Creates `Note` with `title`, `content`, `userId`, `tags`, `color` -> `201` `{ note }`.
  - `PUT`: Expects `{ id, title, content, tags, color }`; returns `400` if `!id`; runs `Note.findOneAndUpdate({ _id: id, userId: session.user.id }, { $set: { title, content, tags, color, updatedAt: new Date() } }, { new: true })`; returns `404` if missing, else `{ note }`.
  - `DELETE`: Reads `?id=...` query param; returns `400` if `!id`; runs `Note.findOneAndDelete({ _id: id, userId: session.user.id })`; returns `404` if missing, else `{ success: true }`.

---

## 6. End-to-End Execution Flows

### 6.1 Note Edit & Floating Window Bidirectional Sync
```text
User edits in Main Editor (src/components/Editor.tsx)
  └─> 1000ms debounce -> useNoteStore.updateNote(id, { content })
        └─> Zustand persist writes localStorage['floating-notes-storage']
              └─> Floating Popup (/floating) picks up change via:
                    (a) window 'storage' event OR (b) 800ms syncFromStorage() poll
                    └─> Updates TipTap if popup .ProseMirror is not focused

User edits in Floating Popup (src/app/floating/page.tsx)
  └─> 500ms debounce -> saveContentToStorage(html)
        └─> Mutates localStorage['floating-notes-storage'] directly
              └─> Main Editor 800ms storagePoll reads localStorage when floatingWindowOpen=true
                    └─> Calls editor.commands.setContent(note.content) if main .ProseMirror is unfocused
```

### 6.2 Email Registration & Cloud Migration Flow
```text
Sidebar Auth Form (src/components/Sidebar.tsx)
  └─> Register mode -> POST /api/register -> bcrypt.hash + insert into MongoDB `users`
        └─> signIn('credentials') -> NextAuth verifies bcrypt.compare -> JWT session cookie
  └─> User clicks Sync button -> migrateLocalToCloud() (src/lib/migrate.ts)
        └─> Reads localStorage notes -> POST /api/notes for each -> clears localStorage notes -> GET /api/notes
```

---

## 7. Known Issues, Subtle Quirks & Extension Guide

Use this section when debugging existing defects or planning where new code belongs.

### 7.1 Known Codebase Quirks & Bugs
1. **Sync state mismatch after `migrateLocalToCloud()` (`src/lib/migrate.ts`, `src/components/Sidebar.tsx`):** `migrateLocalToCloud()` clears `notes` inside raw `localStorage` and fetches MongoDB notes, but `Sidebar.tsx` discards the returned `cloudNotes` array and never updates Zustand in-memory `useNoteStore` state (`notes` stays stale until reload, and reloaded page does not call `fetchCloudNotes()` automatically). Also `syncNoteToCloud()` and `deleteCloudNote()` are never called when editing or deleting notes while signed in.
2. **Partial `PUT /api/notes` overwrites fields (`src/app/api/notes/route.ts`, `src/lib/migrate.ts`):** `PUT` passes `{ title, content, tags, color }` unconditionally into `$set`; calling `syncNoteToCloud({ id, title, content })` omits `tags` and `color` (`undefined`).
3. **Duplicate `getAuthOptions()` (`src/lib/auth.ts` vs `src/app/api/auth/[...nextauth]/route.ts`):** Both files declare identical NextAuth option builders separately. Any auth provider or callback change must update both (or refactor `route.ts` to import `@/lib/auth`).
4. **Top-level `await` in NextAuth route (`src/app/api/auth/[...nextauth]/route.ts` line 72):** `const handler = NextAuth(await getAuthOptions())` runs at module evaluation time; if Next.js evaluates the route during static/build inspection without `MONGODB_URI`, the `try/catch` in `getAdapter()` falls back to `adapterCache = undefined` (disabling the adapter for the process lifetime).
5. **HTML entity decode no-op in Markdown export (`src/lib/exporter.ts` lines 46-50):** `htmlToMarkdown()` runs `md.replace(/&/g, '&')`, `md.replace(/</g, '<')`, etc. instead of replacing `&amp;`, `&lt;`, `&gt;`, `&quot;` back to characters.
6. **`/floating` popup URL rewrite breaks refresh (`src/app/floating/page.tsx` line 187):** `window.history.replaceState(null, '', '/float')` replaces the URL with `/float?` (without `?noteId=...`) and `/float` does not exist as an App Router page, so refreshing the popup results in a 404.
7. **Hardcoded dark colors in `Editor.tsx`:** `EditorToolbar`, empty state (`bg-[#15181c]`), and export dropdown (`bg-[#1e2329]`) use hardcoded dark Tailwind classes instead of `var(--bg)` / `var(--toolbar-bg)`, reducing contrast in Light theme.
8. **Floating popup sync edge cases (`src/components/Editor.tsx`, `src/app/floating/page.tsx`):**
   - `floatingWindowOpen` is persisted in `localStorage` by Zustand (`useNoteStore.ts`), so if the browser restarts while `floatingWindowOpen` was `true`, `Sidebar` shows the blue indicator dot even though no popup window is open.
   - `Editor.tsx` updates in-memory Zustand state cleanly while `floating/page.tsx` mutates `localStorage` directly without rehydrating Zustand's in-memory `notes[]` array unless the main editor switches/edits or reloads.
9. **Unused / Unwired Code:**
   - `useNoteStore.searchQuery` and `setSearchQuery` exist, but `Sidebar.tsx` has no search input and does not filter `notes`.
   - `Note.tags` and `Note.color` exist in both `useNoteStore.ts` and `src/models/Note.ts`, with no UI controls.
   - `GoogleProvider` is configured in NextAuth, but `Sidebar.tsx` renders only the Email/Password form (no `signIn('google')` button).
   - `src/components/FloatingPopup.tsx` and `package.json` packages (`nodemailer`, `@tiptap/extension-color`, `@tiptap/extension-highlight`, `@tiptap/extension-text-style`) are currently unused.
   - `Sidebar.tsx` `handleEmailAuth` closes `showAuth` even when login returns an error (`res?.error`), hiding the error banner immediately.

### 7.2 Quick Extension Guide ("Where to Implement What")

| Feature / Bug Fix Target | Exact File(s) to Modify |
|---|---|
| **Add sidebar note search bar** | Render input in `src/components/Sidebar.tsx` reading/writing `searchQuery` & `setSearchQuery` from `src/store/useNoteStore.ts`; filter `notes` before `.map()`. |
| **Enable full two-way cloud sync** | Add hydration/replace actions in `src/store/useNoteStore.ts`; call `fetchCloudNotes()`, `syncNoteToCloud()`, and `deleteCloudNote()` (`src/lib/migrate.ts`) from `Sidebar.tsx` / `Editor.tsx` when `session?.user?.id` is present; harden `$set` in `src/app/api/notes/route.ts`. |
| **Add Google OAuth sign-in button** | Add `onClick={() => signIn('google')}` button inside `Sidebar.tsx` auth panel; optionally deduplicate `src/app/api/auth/[...nextauth]/route.ts` to reuse `src/lib/auth.ts`. |
| **Add note tags, colors, or TipTap extensions** | Update TipTap `extensions` & toolbar in `src/components/Editor.tsx` and `src/app/floating/page.tsx`; wire tag/color controls in `Sidebar.tsx` or `Editor.tsx` calling `updateNote()` and `PUT /api/notes`. |
| **Fix Markdown/HTML export logic** | Update `htmlToMarkdown()`, `htmlToPlainText()`, or `wrapHtml()` in `src/lib/exporter.ts`. |
| **Modify floating window dimensions, sync, or pin behavior** | Window geometry/features: `src/lib/floating.ts`; open/dock button & closed check: `src/components/FloatingDock.tsx`; popup UI, toolbar & focus loop: `src/app/floating/page.tsx`. |
| **Fix Light mode contrast in main editor** | Replace hardcoded `bg-[#15181c]` / `bg-[#181b20]` / `border-zinc-800` / `text-zinc-*` classes in `src/components/Editor.tsx` with CSS variables from `src/app/globals.css`. |
