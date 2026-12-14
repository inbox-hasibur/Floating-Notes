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
├── package.json                               # Scripts (dev, build, start, lint, test) & deps (Next 16.2.9, React 19.2.4, TipTap, KaTeX, Zustand, NextAuth, Mongoose)
├── package-lock.json                          # NPM lockfile
├── postcss.config.mjs                         # PostCSS config enabling @tailwindcss/postcss v4
├── README.md                                  # Product overview, feature summary, and env setup
├── tsconfig.json                              # Strict TS config with @/* -> ./src/* and allowImportingTsExtensions: true
│
├── docs/
│   ├── about_project.md                       # Problem, solution, tech stack, architecture & DB overview
│   ├── backlog.md                             # SRS requirements checklist, module backlog & Sprint 1-10 tracker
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
    │   │   ├── register/route.ts              # POST email/password registration inserting bcrypt-hashed user into MongoDB `users`
    │   │   └── temp/
    │   │       └── notes/route.ts             # Silent background IP-scoped temporary notes (6-min TTL in MongoDB or memory fallback)
    │   ├── floating/
    │   │   └── page.tsx                       # Desktop popup fallback editor (/floating?noteId=...&title=...)
    │   ├── favicon.ico                        # App & PWA favicon
    │   ├── globals.css                        # Tailwind v4 import, Light/Dark CSS tokens, .no-scrollbar, .ProseMirror (img, a, KaTeX)
    │   ├── layout.tsx                         # Root server layout: Geist fonts, katex.min.css, metadata, manifest, ThemeProvider -> AuthProvider
    │   ├── page.tsx                           # Home ("/") shell: WorkspaceCoordinator + Sidebar + Editor + WorkspaceModal + FloatingMiniPad
    │   └── sitemap.ts                         # Next.js MetadataRoute.Sitemap returning https://floatingnotes.app
    │
    ├── components/
    │   ├── AuthProvider.tsx                   # Client NextAuth <SessionProvider refetchInterval={300}> wrapper
    │   ├── Editor.tsx                         # Main writing canvas: Rich / Raw MD toggle, Image/LaTeX/Export, live PiP sync, welcome screen
    │   ├── FloatingDock.tsx                   # Dual floating trigger: Bezelless in-app "Card" toggle + OS Always-on-Top "Float" PiP/popup
    │   ├── FloatingMiniPad.tsx                # 100% bezelless draggable, collapsible, corner-resizable in-viewport card (mobile & desktop)
    │   ├── FloatingPiPContent.tsx             # Ultra-slim Document PiP portal (30px header, collapsible Aa toolbar, note cycling, 0ms sync)
    │   ├── FloatingToolbar.tsx                # Shared compact formatting toolbar across PiP, /floating popup, and FloatingMiniPad
    │   ├── Sidebar.tsx                        # Responsive drawer/rail: Access switcher, New Note, .md import, live search, pin/rename/delete
    │   ├── ThemeProvider.tsx                  # Client next-themes provider (attribute="class", defaultTheme="dark", enableSystem=false)
    │   ├── WorkspaceCoordinator.tsx           # Hydrates Account, Keyword, or background IP guest notes on mount / session changes
    │   └── WorkspaceModal.tsx                 # 3-tab Access modal: Keyword (No Password + privacy advisory), Email Login/Register, Google OAuth
    │
    ├── lib/
    │   ├── auth.ts                            # Server getAuthOptions(), isGoogleAuthEnabled(), resolveAuthSecret()
    │   ├── core.test.ts                       # Node built-in test suite (keyword, markdown/math/exporter, temp IP store, mapper, store)
    │   ├── db/
    │   │   ├── mongodb.ts                     # Cached Mongoose connection helper dbConnect() using process.env.MONGODB_URI
    │   │   └── mongodbClient.ts               # Cached MongoClient promise helper getClientPromise() for adapter & raw auth queries
    │   ├── editorExtensions.ts                # Shared createNoteExtensions(), handleRichPaste(), handleRichDrop() (images + Markdown + LaTeX)
    │   ├── exporter.ts                        # htmlToMarkdown(), htmlToPlainText(), wrapHtml(), exportAsMarkdown/PlainText/Html (image & LaTeX aware)
    │   ├── floating.ts                        # Document PiP launcher (disallowReturnToOpener + <base> CSS/font cloning), popup fallback, BroadcastChannel
    │   ├── imageHelper.ts                     # extractImageFiles() & client canvas image compressor fileToCompressedDataUrl()
    │   ├── keyword.ts                         # Isomorphic keyword normalization, validation, strength scoring & random generator
    │   ├── keyword-server.ts                  # Server SHA-256 keyword hashing & request cookie/header extractor
    │   ├── markdownHelper.ts                  # looksLikeMarkdown() & markdownToHtml() supporting code blocks, images, links & LaTeX
    │   ├── mathExtension.tsx                  # Custom TipTap InlineMath ($...$) and BlockMath ($$...$$) nodes with click-to-edit KaTeX views
    │   ├── migrate.ts                         # Client cloud REST wrappers for Account (/api/notes), Keyword (/api/keyword/*), & Guest Temp (/api/temp/notes)
    │   ├── note-mapper.ts                     # Shared server note serializer, ObjectId validator & partial patch builder
    │   ├── noteColors.ts                      # Shared 6-color note accent palette & hex lookup helper
    │   ├── temp-server.ts                     # Client IP extraction, SHA-256 hashing, 6-min TTL constants & in-memory fallback store
    │   └── workspaceActions.ts                # Unified imperative store+cloud actions (0ms Zustand updates + debounced remote sync + guest merge)
    │
    ├── models/
    │   ├── Note.ts                            # Mongoose Note schema (ownerType: user|keyword|temp, userId, keywordHash, ipHash, expiresAt TTL)
    │   └── User.ts                            # Mongoose User schema (name, email unique/lowercase, password select:false, image, emailVerified)
    │
    ├── store/
    │   └── useNoteStore.ts                    # Zustand partialized store ("floating-notes-storage"): notes[], activeNoteId, searchQuery, workspaceMode
    │
    └── types/
        └── next-auth.d.ts                     # TypeScript augmentation adding `id: string` to `next-auth` Session['user']
```

---

## 2. Tech Stack, Runtime & Environment Variables

| Item | Details |
|---|---|
| **Framework & UI** | Next.js `16.2.9` (App Router), React `19.2.4`, TypeScript `^5`, Tailwind CSS `^4` (`@tailwindcss/postcss`), `lucide-react` `^1.21.0`, `next-themes` `^0.4.6` |
| **Editor, Images & Math** | TipTap `^3.27.1` (`@tiptap/react`, `StarterKit`, `Placeholder`, `Underline`, `@tiptap/extension-image`), custom `InlineMath`/`BlockMath` (`src/lib/mathExtension.tsx`), `katex` `^0.16.21` |
| **State & Sync** | Zustand `^5.0.14` (`persist` with `partialize` -> `'floating-notes-storage'`), `BroadcastChannel` (`'floatnote-sync'`), 0ms store + `800ms` debounced server sync |
| **Auth & DB** | `next-auth` `^4.24.14`, `@auth/mongodb-adapter` `^3.11.2`, `bcryptjs` `^3.0.3`, `mongodb` `^6.10.0`, `mongoose` `^9.7.2` + `temp-server.ts` memory fallback |
| **Env Vars** | `MONGODB_URI`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, optional `GOOGLE_ID` & `GOOGLE_SECRET` (see `.env.example`) |
| **Verification** | `npm.cmd test` (`node --test src/lib/core.test.ts`), `npx.cmd tsc --noEmit`, `npm.cmd run lint`, `npm.cmd run build` |

---

## 3. Visual Architecture & Dependency Graphs

### 3.1 Full-Stack Architecture & Live Sync Flow

```mermaid
flowchart TD
    BrowserMain["Main Workspace (src/app/page.tsx)"]
    PiPWindow["Slim Document PiP Window\n(createPortal -> FloatingPiPContent)"]
    BezellessCard["Bezelless Floating Card\n(FloatingMiniPad.tsx)"]
    PopupWindow["Desktop Popup Fallback\n(/floating -> src/app/floating/page.tsx)"]
    LocalStore["localStorage\nkey: 'floating-notes-storage'"]
    BChannel["BroadcastChannel\n'floatnote-sync'"]

    subgraph ClientCore["Client State, Extensions & Actions"]
        Store["useNoteStore\n(0ms in-memory updates)"]
        Actions["workspaceActions.ts\n(0ms local + 800ms remote debounce)"]
        EditorExt["editorExtensions.ts\n(Image + Markdown + KaTeX)"]
        Migrate["src/lib/migrate.ts"]
        FloatLib["src/lib/floating.ts"]
        Exporter["src/lib/exporter.ts"]
    end

    subgraph GuestApi["Default Guest Mode (Reload & Tab Resilience)"]
        TempNotes["/api/temp/notes\nGET, POST, PUT, DELETE"]
        TempLib["src/lib/temp-server.ts\nIP SHA-256 (6-min TTL) + Memory Fallback"]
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
        NoteModel["src/models/Note.ts\n(TTL index on expiresAt)"]
        UserModel["src/models/User.ts"]
        MongoDB[("MongoDB\nusers & notes")]
    end

    BrowserMain <--> Store
    PiPWindow <--> Store
    BezellessCard <--> Store
    PopupWindow <--> LocalStore
    PopupWindow <--> BChannel
    BrowserMain <--> BChannel
    Store <--> LocalStore

    BrowserMain --> EditorExt
    PiPWindow --> EditorExt
    BezellessCard --> EditorExt
    BrowserMain --> Exporter
    BrowserMain --> FloatLib
    FloatLib --> PiPWindow
    FloatLib --> PopupWindow

    Actions --> Store
    Actions --> Migrate
    Migrate --> TempNotes
    Migrate --> KwSession
    Migrate --> KwNotes
    Migrate --> NotesApi

    TempNotes --> TempLib
    TempNotes --> Mapper
    TempNotes --> MongooseConn
    TempNotes --> NoteModel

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

---

## 4. Module & File-to-File Dependency Matrix

### 4.1 Frontend & Client Modules

| File | Imports From | Browser / Package APIs | Consumed By |
|---|---|---|---|
| `src/app/layout.tsx` | `AuthProvider`, `ThemeProvider`, `globals.css` | `next/font/google`, `katex/dist/katex.min.css` | Next.js App Router |
| `src/app/page.tsx` | `WorkspaceCoordinator`, `Sidebar`, `Editor`, `WorkspaceModal`, `FloatingMiniPad` | None (Server Component) | `/` route |
| `src/components/WorkspaceCoordinator.tsx` | `useNoteStore`, `workspaceActions` | `next-auth/react` (`useSession`), `sessionStorage` | `src/app/page.tsx` |
| `src/components/WorkspaceModal.tsx` | `useNoteStore`, `keyword`, `workspaceActions` | `next-auth/react`, `fetch('/api/register')` | `src/app/page.tsx` |
| `src/components/Sidebar.tsx` | `useNoteStore`, `exporter`, `markdownHelper`, `noteColors`, `workspaceActions` | `next-auth/react`, `next-themes`, `File.text()` | `src/app/page.tsx` |
| `src/components/Editor.tsx` | `useNoteStore`, `noteColors`, `exporter`, `imageHelper`, `markdownHelper`, `editorExtensions`, `floating`, `workspaceActions`, `FloatingDock` | `@tiptap/react`, `navigator.clipboard`, `document.hasFocus()` | `src/app/page.tsx` |
| `src/components/FloatingDock.tsx` | `useNoteStore`, `floating`, `FloatingPiPContent` | `react-dom` (`createPortal`), `useSyncExternalStore` | `src/components/Editor.tsx` |
| `src/components/FloatingPiPContent.tsx` | `useNoteStore`, `editorExtensions`, `exporter`, `imageHelper`, `noteColors`, `workspaceActions`, `FloatingToolbar` | `@tiptap/react`, `pipWindow.document.hasFocus()` | `FloatingDock.tsx` |
| `src/components/FloatingMiniPad.tsx` | `useNoteStore`, `editorExtensions`, `exporter`, `imageHelper`, `noteColors`, `workspaceActions`, `FloatingToolbar` | `@tiptap/react`, `PointerEvent` drag/resize | `src/app/page.tsx` |
| `src/components/FloatingToolbar.tsx` | None | `@tiptap/react`, `lucide-react` | `FloatingPiPContent`, `floating/page`, `FloatingMiniPad` |
| `src/app/floating/page.tsx` | `floating`, `editorExtensions`, `exporter`, `imageHelper`, `migrate`, `noteColors`, `FloatingToolbar` | `@tiptap/react`, `localStorage`, `BroadcastChannel`, `document.hasFocus()` | `/floating` popup window |
| `src/lib/editorExtensions.ts` | `mathExtension`, `imageHelper`, `markdownHelper` | `@tiptap/starter-kit`, `placeholder`, `underline`, `image` | `Editor`, `FloatingPiPContent`, `FloatingMiniPad`, `floating/page` |
| `src/lib/mathExtension.tsx` | None | `@tiptap/core`, `@tiptap/react`, `katex` | `editorExtensions.ts` |
| `src/lib/imageHelper.ts` | None | `FileReader`, `HTMLCanvasElement`, `Image` | `editorExtensions.ts`, `Editor`, `FloatingPiPContent`, `FloatingMiniPad`, `floating/page` |
| `src/lib/markdownHelper.ts` | None | Pure regex/parser helpers | `editorExtensions.ts`, `Editor`, `Sidebar`, `core.test.ts` |
| `src/lib/exporter.ts` | None | `Blob`, `URL.createObjectURL`, `document.createElement` | `Editor`, `Sidebar`, `FloatingPiPContent`, `FloatingMiniPad`, `floating/page`, `core.test.ts` |

### 4.2 Backend APIs, Database & Models

| File | Imports From | External Packages | Consumed By |
|---|---|---|---|
| `src/lib/db/mongodb.ts` | None | `mongoose` | `/api/notes`, `/api/keyword/*`, `/api/temp/*` |
| `src/lib/db/mongodbClient.ts` | None | `mongodb` (`MongoClient`) | `src/lib/auth.ts`, `/api/register` |
| `src/models/User.ts` | None | `mongoose` | Schema definition for `users` |
| `src/models/Note.ts` | None | `mongoose` | `/api/notes`, `/api/keyword/*`, `/api/temp/*` |
| `src/lib/temp-server.ts` | `note-mapper` (types) | Node `crypto` (`sha256`, `randomBytes`) | `/api/temp/notes`, `core.test.ts` |
| `src/lib/keyword-server.ts` | `keyword.ts` | Node `crypto` (`sha256`) | `/api/keyword/session`, `/api/keyword/notes` |
| `src/lib/note-mapper.ts` | None | `mongoose` (`Types.ObjectId.isValid`) | `/api/notes`, `/api/keyword/notes`, `/api/temp/notes`, `core.test.ts` |
| `src/lib/auth.ts` | `mongodbClient` | `next-auth`, `GoogleProvider`, `CredentialsProvider`, `@auth/mongodb-adapter`, `bcryptjs`, `crypto` | `/api/auth/[...nextauth]`, `/api/notes` |
| `src/app/api/auth/[...nextauth]/route.ts` | `src/lib/auth.ts` | `next-auth`, `next/server` | `/api/auth/*` |
| `src/app/api/register/route.ts` | `mongodbClient` | `next/server`, `bcryptjs` | `WorkspaceModal.tsx` |
| `src/app/api/keyword/session/route.ts` | `mongodb`, `Note`, `keyword`, `keyword-server` | `next/server` | `src/lib/migrate.ts` |
| `src/app/api/keyword/notes/route.ts` | `mongodb`, `Note`, `keyword-server`, `note-mapper` | `next/server` | `src/lib/migrate.ts` |
| `src/app/api/temp/notes/route.ts` | `mongodb`, `Note`, `note-mapper`, `temp-server` | `next/server` | `src/lib/migrate.ts` |
| `src/app/api/notes/route.ts` | `auth`, `mongodb`, `Note`, `note-mapper` | `next/server`, `next-auth` (`getServerSession`) | `src/lib/migrate.ts` |

---

## 5. Module & Code-Level Logic Breakdown

### 5.1 State, Live Sync & Guest IP Persistence (`useNoteStore.ts`, `workspaceActions.ts`, `WorkspaceCoordinator.tsx`)
- **`WorkspaceMode`:** `'local' | 'keyword' | 'account'` (`local` is the seamless default guest mode).
- **`workspaceActions.ts`:**
  - `getSyncTarget()`: returns `'account'` when signed in, `'keyword'` when keyword active, or `'temp'` (`/api/temp/notes`) silently when in guest `'local'` mode.
  - `updateAndSyncNote(id, updates, immediate = false)`: calls `store.updateNote(id, updates)` at **0ms** so floating windows and main editor reflect changes immediately, while debouncing remote `PUT`/`POST` (`800ms`). If a guest temp server record expired after 6 minutes, recreates it silently on the next edit so local edits are never lost.
  - `hydrateGuestTempWorkspace()`: runs on initial load when in `'local'` guest mode (`WorkspaceCoordinator.tsx`), merging non-expired `/api/temp/notes` entries by `id` (keeping newer `updatedAt`) with `localStorage` so notes survive reloads and cross-tab switches.
  - `connectKeywordWorkspace` & `connectAccountWorkspace`: switch into Keyword or Email/Google modes, optionally bulk-pushing existing guest notes.

### 5.2 IP-Scoped Server Temp Store (`temp-server.ts`, `/api/temp/notes`)
- **`TEMP_NOTE_TTL_MS`:** `360000` (6 minutes).
- **`extractClientIp(request)` & `hashClientIp(ip)`:** Reads `x-forwarded-for` / `x-real-ip` / `cf-connecting-ip`, normalizes localhost IPv6, hashes with SHA-256.
- **Storage Routing:** Uses MongoDB `Note` (`ownerType: 'temp'`, `ipHash`, `expiresAt` TTL index) when `MONGODB_URI` is set, or `globalThis.__floatnoteTempStore` in-memory map when unset locally.

### 5.3 Advanced Editor: Images, Markdown & LaTeX (`imageHelper.ts`, `markdownHelper.ts`, `mathExtension.tsx`, `editorExtensions.ts`)
- **`imageHelper.ts`:** `extractImageFiles()` + `fileToCompressedDataUrl()` (canvas WebP/JPEG compression above 140 KB, max width 1200px).
- **`markdownHelper.ts`:** `looksLikeMarkdown()` + `markdownToHtml()` (headings, lists, code blocks, images, links, `$inline$` & `$$block$$` math).
- **`mathExtension.tsx`:** `InlineMath` (`$...$` InputRule) and `BlockMath` (`$$...$$` InputRule) rendered with `katex.renderToString` and click-to-edit NodeViews.
- **`editorExtensions.ts`:** `createNoteExtensions()`, `handleRichPaste()` (clipboard screenshots + Markdown text), `handleRichDrop()` (dropped images + `.md`/`.txt` files).
- **`exporter.ts`:** `htmlToMarkdown()`, `htmlToPlainText()`, `wrapHtml()`, preserving images and LaTeX syntax cleanly.

### 5.4 Live-Synced Floating Surfaces (`floating.ts`, `FloatingDock.tsx`, `FloatingPiPContent.tsx`, `FloatingMiniPad.tsx`, `floating/page.tsx`)
- **`FloatingDock.tsx`:** Provides a single clean **`Float`** (`Layers` icon) / **`Dock`** button. On desktop Chromium it opens Document PiP (`350x270`, `disallowReturnToOpener: true`), cloning exact `<link>`/`<style>` nodes and `body.className` via `copyStylesToWindow()`. Falls back to `/floating` popup on non-PiP desktop browsers, or `FloatingMiniPad` on mobile/popup-blocked viewports.
- **Zero-Loop Real-Time Sync:**
  - `Editor.tsx` scopes focus checks via `document.hasFocus() && mainEditorWrapRef.current?.contains(document.activeElement)` and updates TipTap via `editor.commands.setContent(..., { emitUpdate: false })`.
  - `FloatingPiPContent.tsx` checks `pipWindow.document.hasFocus() && pipWindow.document.activeElement?.closest('.ProseMirror')` with `{ emitUpdate: false }`.
  - `FloatingMiniPad.tsx` checks `padWrapperRef.current?.contains(document.activeElement)` with `{ emitUpdate: false }`.
  - `FloatingPiPContent.tsx`, `FloatingMiniPad.tsx`, and `/floating/page.tsx` share the Layer Card styling (`34px` `bg-sidebar` header with grip icon, color dot, `Aa` collapsed toolbar toggle, Copy `.md`, `X`, and `bg-card` body).

### 5.5 Auth & Keyword APIs (`auth.ts`, `/api/keyword/*`, `/api/notes`, `/api/register`)
- **`src/lib/auth.ts`:** `resolveAuthSecret()` returns `NEXTAUTH_SECRET` / `AUTH_SECRET` or an ephemeral CSPRNG secret when unset locally so `/api/auth/*` and `/api/notes` return clean `200`/`401` instead of `500`.

---

## 6. End-to-End Execution Flows

### 6.1 Seamless Guest Note Across Reloads & Tabs
```text
User lands without logging in -> clicks "New Note" -> types immediately
  ├─> 0ms: Zustand updates in-memory + persists to localStorage['floating-notes-storage']
  └─> 800ms debounce: POST/PUT /api/temp/notes stores IP-hashed 6-min backup
        └─> Page reload or new tab -> WorkspaceCoordinator calls hydrateGuestTempWorkspace()
              └─> Merges active IP server notes + localStorage by id/updatedAt
```

### 6.2 Real-Time Floating <-> Main Editor Sync
```text
User types in Document PiP (FloatingPiPContent) or Bezelless Card (FloatingMiniPad)
  └─> onUpdate -> updateAndSyncNote() updates Zustand at 0ms
        └─> Main Editor sees !isActivelyFocusedHere -> editor.commands.setContent(html, { emitUpdate: false })
              └─> Main note & Sidebar snippet update immediately character-for-character
```

---

## 7. Known Edge Cases & Quick Extension Guide

### 7.1 Edge Cases to Keep in Mind
- **Browser Native Origin Bar in Document PiP:** Chromium browsers always display a thin OS origin strip (e.g. `localhost:3000`) at the top of external `documentPictureInPicture` windows for anti-phishing security; `disallowReturnToOpener: true` hides the redundant return-to-tab control while keeping cross-app always-on-top floating working everywhere outside the browser.
- **Image payload size:** `fileToCompressedDataUrl()` compresses images > 140 KB via `<canvas>` to WebP/JPEG (`maxWidth: 1200`), keeping `localStorage` and MongoDB document sizes compact.
- **Google OAuth requires env vars:** `WorkspaceModal` checks `getProviders()` and informs the user if `GOOGLE_ID`/`GOOGLE_SECRET` are unset.

### 7.2 Where to Implement Future Changes

| Target Feature | Exact File(s) to Update |
|---|---|
| Adjust IP temporary backup TTL | Update `TEMP_NOTE_TTL_MS` in `src/lib/temp-server.ts`. |
| Add TipTap extension or toolbar button | `src/lib/editorExtensions.ts`, `src/components/Editor.tsx`, `src/components/FloatingToolbar.tsx`. |
| Adjust image compression settings | `src/lib/imageHelper.ts`. |
| Customize Markdown or LaTeX syntax | `src/lib/markdownHelper.ts`, `src/lib/exporter.ts`, `src/lib/mathExtension.tsx`. |
| Customize PiP or Bezelless Card layout | `src/lib/floating.ts`, `src/components/FloatingDock.tsx`, `src/components/FloatingPiPContent.tsx`, `src/components/FloatingMiniPad.tsx`, `src/app/floating/page.tsx`. |
