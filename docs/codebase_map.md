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
    │   │       └── notes/route.ts             # GET/POST/PUT/DELETE IP-scoped 6-minute temporary notes (MongoDB TTL + in-memory fallback)
    │   ├── floating/
    │   │   └── page.tsx                       # Redesigned desktop popup fallback editor (/floating?noteId=...&title=...)
    │   ├── favicon.ico                        # App & PWA favicon
    │   ├── globals.css                        # Tailwind v4 import, Light/Dark CSS tokens, .no-scrollbar, .ProseMirror (img, a, KaTeX)
    │   ├── layout.tsx                         # Root server layout: Geist fonts, katex.min.css, metadata, manifest, ThemeProvider -> AuthProvider
    │   ├── page.tsx                           # Home ("/") shell: WorkspaceCoordinator + Sidebar + Editor + WorkspaceModal + FloatingMiniPad
    │   └── sitemap.ts                         # Next.js MetadataRoute.Sitemap returning https://floatingnotes.app
    │
    ├── components/
    │   ├── AuthProvider.tsx                   # Client NextAuth <SessionProvider refetchInterval={300}> wrapper
    │   ├── Editor.tsx                         # Main writing canvas: Rich / Raw MD toggle, Image/LaTeX/Export, scrollable toolbar, Temp strip
    │   ├── FloatingDock.tsx                   # Adaptive Float/Dock button: Document PiP portal -> Popup fallback -> Mobile Mini-Pad
    │   ├── FloatingMiniPad.tsx                # Redesigned mobile/fallback draggable, collapsible, corner-resizable floating card
    │   ├── FloatingPiPContent.tsx             # Redesigned FIFA-style Document PiP card (2px accent, cycle arrows, minimal toggle, KaTeX/images)
    │   ├── FloatingToolbar.tsx                # Shared compact formatting toolbar across PiP, /floating popup, and FloatingMiniPad
    │   ├── Sidebar.tsx                        # Responsive drawer/rail: workspace pill, New Note, .md import, Temp 6m button, live search
    │   ├── TempCountdown.tsx                  # Live MM:SS countdown badge & automatic expiry pruning hook for temporary IP notes
    │   ├── ThemeProvider.tsx                  # Client next-themes provider (attribute="class", defaultTheme="dark", enableSystem=false)
    │   ├── WorkspaceCoordinator.tsx           # Auto-hydrates Account, Keyword, or Temp workspace on mount / session changes
    │   └── WorkspaceModal.tsx                 # 4-tab Access modal: Temp (6 min IP), Keyword (No Pass + advisory), Email Login/Register, Google OAuth
    │
    ├── lib/
    │   ├── auth.ts                            # Server getAuthOptions(), isGoogleAuthEnabled(), resolveAuthSecret()
    │   ├── core.test.ts                       # Node built-in test suite (keyword, markdown/math/exporter, temp IP store, mapper, store)
    │   ├── db/
    │   │   ├── mongodb.ts                     # Cached Mongoose connection helper dbConnect() using process.env.MONGODB_URI
    │   │   └── mongodbClient.ts               # Cached MongoClient promise helper getClientPromise() for adapter & raw auth queries
    │   ├── editorExtensions.ts                # Shared createNoteExtensions(), handleRichPaste(), handleRichDrop() (images + Markdown + LaTeX)
    │   ├── exporter.ts                        # htmlToMarkdown(), htmlToPlainText(), wrapHtml(), exportAsMarkdown/PlainText/Html (image & LaTeX aware)
    │   ├── floating.ts                        # Document PiP launcher (with <base> font/CSS cloning), popup fallback, BroadcastChannel sync
    │   ├── imageHelper.ts                     # extractImageFiles() & client canvas image compressor fileToCompressedDataUrl()
    │   ├── keyword.ts                         # Isomorphic keyword normalization, validation, strength scoring & random generator
    │   ├── keyword-server.ts                  # Server SHA-256 keyword hashing & request cookie/header extractor
    │   ├── markdownHelper.ts                  # looksLikeMarkdown() & markdownToHtml() supporting code blocks, images, links & LaTeX
    │   ├── mathExtension.tsx                  # Custom TipTap InlineMath ($...$) and BlockMath ($$...$$) nodes with click-to-edit KaTeX views
    │   ├── migrate.ts                         # Client cloud REST wrappers for Account (/api/notes), Keyword (/api/keyword/*), & Temp (/api/temp/notes)
    │   ├── note-mapper.ts                     # Shared server note serializer (incl. expiresAt), ObjectId validator & partial patch builder
    │   ├── noteColors.ts                      # Shared 6-color note accent palette & hex lookup helper
    │   ├── temp-server.ts                     # Client IP extraction, SHA-256 hashing, 6-min TTL constants & in-memory fallback store
    │   └── workspaceActions.ts                # Unified imperative store+cloud actions (create, debounced save, delete, connect, prune, wipe)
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
| **State & Sync** | Zustand `^5.0.14` (`persist` with `partialize` -> `'floating-notes-storage'`), `BroadcastChannel` (`'floatnote-sync'`), debounced `900ms` cloud `PUT`/`POST` |
| **Auth & DB** | `next-auth` `^4.24.14`, `@auth/mongodb-adapter` `^3.11.2`, `bcryptjs` `^3.0.3`, `mongodb` `^6.10.0`, `mongoose` `^9.7.2` + `temp-server.ts` memory fallback |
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

    subgraph ClientCore["Client State, Extensions & Actions"]
        Store["useNoteStore\n(src/store/useNoteStore.ts)"]
        Actions["workspaceActions.ts"]
        EditorExt["editorExtensions.ts\n(Image + Markdown + KaTeX)"]
        Migrate["src/lib/migrate.ts"]
        FloatLib["src/lib/floating.ts"]
        Exporter["src/lib/exporter.ts"]
    end

    subgraph TempApi["Temporary 6-Min IP API"]
        TempNotes["/api/temp/notes\nGET, POST, PUT, DELETE"]
        TempLib["src/lib/temp-server.ts\nIP SHA-256 + Memory Fallback"]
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

    BrowserMain --> Store
    BrowserMain --> Actions
    BrowserMain --> EditorExt
    BrowserMain --> Exporter
    BrowserMain --> FloatLib
    FloatLib --> PiPWindow
    FloatLib --> PopupWindow
    BrowserMain --> MobileOverlay

    PiPWindow --> Actions
    PiPWindow --> EditorExt
    MobileOverlay --> Actions
    MobileOverlay --> EditorExt
    PopupWindow <--> LocalStore
    PopupWindow <--> BChannel
    BrowserMain <--> BChannel
    Store <--> LocalStore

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

### 3.2 Shared Floating & Editor Extension Wiring

```mermaid
flowchart LR
    EditorExt["editorExtensions.ts"] --> ImageHelp["imageHelper.ts\n(canvas compression)"]
    EditorExt --> MdHelp["markdownHelper.ts\n(looksLikeMarkdown, markdownToHtml)"]
    EditorExt --> MathExt["mathExtension.tsx\n(InlineMath & BlockMath + KaTeX)"]

    Editor["Editor.tsx"] --> EditorExt
    PiP["FloatingPiPContent.tsx"] --> EditorExt
    Popup["floating/page.tsx"] --> EditorExt
    Mini["FloatingMiniPad.tsx"] --> EditorExt

    SharedBar["FloatingToolbar.tsx"] --> PiP
    SharedBar --> Popup
    SharedBar --> Mini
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
| `src/components/Sidebar.tsx` | `useNoteStore`, `exporter`, `markdownHelper`, `noteColors`, `workspaceActions`, `TempCountdown` | `next-auth/react`, `next-themes`, `File.text()` | `src/app/page.tsx` |
| `src/components/Editor.tsx` | `useNoteStore`, `noteColors`, `exporter`, `imageHelper`, `markdownHelper`, `editorExtensions`, `floating`, `workspaceActions`, `FloatingDock`, `TempCountdown` | `@tiptap/react`, `navigator.clipboard` | `src/app/page.tsx` |
| `src/components/FloatingDock.tsx` | `useNoteStore`, `floating`, `FloatingPiPContent` | `react-dom` (`createPortal`), `useSyncExternalStore` | `src/components/Editor.tsx` |
| `src/components/FloatingPiPContent.tsx` | `useNoteStore`, `editorExtensions`, `exporter`, `imageHelper`, `noteColors`, `workspaceActions`, `FloatingToolbar`, `TempCountdown` | `@tiptap/react`, `pipWindow.navigator.clipboard` | `FloatingDock.tsx` |
| `src/components/FloatingMiniPad.tsx` | `useNoteStore`, `editorExtensions`, `noteColors`, `workspaceActions`, `FloatingToolbar`, `TempCountdown` | `@tiptap/react`, `PointerEvent` drag/resize | `src/app/page.tsx` |
| `src/components/FloatingToolbar.tsx` | None | `@tiptap/react`, `lucide-react` | `FloatingPiPContent`, `floating/page`, `FloatingMiniPad` |
| `src/components/TempCountdown.tsx` | `workspaceActions` | `setInterval` 1s ticker | `Sidebar`, `Editor`, `FloatingPiPContent`, `FloatingMiniPad`, `floating/page` |
| `src/app/floating/page.tsx` | `floating`, `editorExtensions`, `exporter`, `imageHelper`, `migrate`, `noteColors`, `FloatingToolbar`, `TempCountdown` | `@tiptap/react`, `localStorage`, `BroadcastChannel`, `window.focus` | `/floating` popup window |
| `src/lib/editorExtensions.ts` | `mathExtension`, `imageHelper`, `markdownHelper` | `@tiptap/starter-kit`, `placeholder`, `underline`, `image` | `Editor`, `FloatingPiPContent`, `FloatingMiniPad`, `floating/page` |
| `src/lib/mathExtension.tsx` | None | `@tiptap/core`, `@tiptap/react`, `katex` | `editorExtensions.ts` |
| `src/lib/imageHelper.ts` | None | `FileReader`, `HTMLCanvasElement`, `Image` | `editorExtensions.ts`, `Editor`, `FloatingPiPContent`, `floating/page` |
| `src/lib/markdownHelper.ts` | None | Pure regex/parser helpers | `editorExtensions.ts`, `Editor`, `Sidebar`, `core.test.ts` |
| `src/lib/exporter.ts` | None | `Blob`, `URL.createObjectURL`, `document.createElement` | `Editor`, `Sidebar`, `FloatingPiPContent`, `floating/page`, `core.test.ts` |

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

### 5.1 State & Sync Layer (`useNoteStore.ts`, `workspaceActions.ts`, `migrate.ts`)
- **`Note` Interface (`src/store/useNoteStore.ts`):**
  `{ id: string; title: string; content: string; tags: string[]; color: NoteColor; isPinned: boolean; updatedAt: number; expiresAt?: number | null }`
  where `WorkspaceMode` is `'local' | 'temp' | 'keyword' | 'account'`.
- **Persisted State (`partialize`):** Saves `notes`, `activeNoteId`, `searchQuery`, `workspaceMode`, and `activeKeyword` to `localStorage['floating-notes-storage']`.
- **`isSyncedCloudId(id)`:** Matches 24-char MongoDB ObjectIds OR `tmp-...` memory-store IDs.
- **`workspaceActions.ts`:**
  - `connectTempWorkspace(mergeLocal, autoCreateIfEmpty)`: Clears keyword cookie, calls `/api/temp/notes` (auto-creating a `"Temporary Note (6 min)"` if empty), sets `workspaceMode: 'temp'`.
  - `pruneExpiredTempNotes()`: Filters out notes where `expiresAt <= Date.now()` when `workspaceMode === 'temp'`.
  - `wipeTempWorkspace()`: Calls `DELETE /api/temp/notes?all=true` and resets to clean local scratchpad.
  - `connectKeywordWorkspace`, `connectAccountWorkspace`, `createAndSyncNote`, `updateAndSyncNote`, `deleteAndSyncNote`, `refreshActiveCloudWorkspace`: Unified across `'temp'`, `'keyword'`, and `'account'`.

### 5.2 IP-Scoped 6-Minute Temporary Notes (`temp-server.ts`, `/api/temp/notes`, `TempCountdown.tsx`)
- **`TEMP_NOTE_TTL_MS`:** `360000` (6 minutes).
- **`extractClientIp(request)`:** Reads `x-forwarded-for` (first entry), `x-real-ip`, `cf-connecting-ip`, normalizes `::ffff:` / `::1` -> `'127.0.0.1'`.
- **`hashClientIp(ip)`:** SHA-256 of `floatnote:temp-ip:v1:${ip}`.
- **Storage Routing in `/api/temp/notes`:**
  - When `process.env.MONGODB_URI` is present: persists in `notes` collection with `ownerType: 'temp'`, `ipHash`, `expiresAt`, actively deletes expired docs before returning active ones (`expiresAt: { $gt: now }`), and relies on MongoDB's `{ expiresAt: 1 }, { expireAfterSeconds: 0 }` TTL index.
  - When `MONGODB_URI` is unset: stores in `globalThis.__floatnoteTempStore` (`Map<ipHash, TempMemoryNote[]>`) with eager expiration filtering on every read/write/delete.
- **`TempCountdown.tsx`:** Updates every 1s to show `MM:SS` (amber normally, red under 60s) and triggers `pruneExpiredTempNotes()` at `00:00`.

### 5.3 Advanced Editor: Images, Markdown & LaTeX (`imageHelper.ts`, `markdownHelper.ts`, `mathExtension.tsx`, `editorExtensions.ts`)
- **`src/lib/imageHelper.ts`:** `extractImageFiles()` pulls pasted/dropped images; `fileToCompressedDataUrl()` preserves small files (`<= 140 KB`) and scales larger images (`> 1200px` max width) to WebP/JPEG via `<canvas>`.
- **`src/lib/markdownHelper.ts`:** `looksLikeMarkdown()` detects headings, lists, blockquotes, fenced code, bold, links/images, and `$$math$$`; `markdownToHtml()` converts Markdown (including `$inline$` and `$$block$$` math and `![alt](src)`) into TipTap HTML while safely escaping raw HTML characters.
- **`src/lib/mathExtension.tsx`:**
  - `InlineMath`: `<span data-math="inline" data-latex="...">` with `$...$` `InputRule` and click-to-edit inline input rendering via `katex.renderToString(..., { displayMode: false, throwOnError: false })`.
  - `BlockMath`: `<div data-math="block" data-latex="...">` with `$$...$$` `InputRule` and click-to-edit multiline LaTeX textarea (`Ctrl+Enter` or blur renders via KaTeX `displayMode: true`).
- **`src/lib/editorExtensions.ts`:** Exports `createNoteExtensions()`, `handleRichPaste()` (handles clipboard screenshots AND pasted `.md` text), and `handleRichDrop()` (handles dropped images AND dropped `.md`/`.txt` files).
- **`src/lib/exporter.ts`:** Bidirectional Markdown serialization (`htmlToMarkdown` restores `$latex$`, `$$latex$$`, and `![alt](src)`), plain-text extraction (`htmlToPlainText`), and styled HTML wrapper (`wrapHtml`).

### 5.4 Redesigned Floating Views (`FloatingToolbar.tsx`, `FloatingPiPContent.tsx`, `floating/page.tsx`, `FloatingMiniPad.tsx`)
- **`src/lib/floating.ts`:** `copyStylesToWindow()` injects `<base href="${window.location.origin}/">` into the Document PiP `<head>` before cloning CSS rules/links so KaTeX fonts (`/_next/static/media/...`) and CSS variables render identically inside `about:blank` PiP windows.
- **`FloatingPiPContent.tsx` & `floating/page.tsx`:** Feature a `2.5px` note color top bar, `ON TOP` / `PINNED` pill, Prev/Next note cycling (`FloatingPiPContent`), inline editable title, collapsible `FloatingToolbar` toggle (`SlidersHorizontal`), Copy Markdown button, Image + LaTeX support, word counter, and `TempCountdown`.
- **`FloatingMiniPad.tsx`:** Mobile/popup-blocked draggable (`PointerEvent`) & corner-resizable overlay with matching `2.5px` accent bar, `TempCountdown`, collapse toggle, and collapsible `FloatingToolbar`.

### 5.5 Auth, Keyword & Account APIs (`auth.ts`, `/api/keyword/*`, `/api/notes`, `/api/register`)
- **`src/lib/auth.ts`:** `resolveAuthSecret()` returns `NEXTAUTH_SECRET` / `AUTH_SECRET` or generates an ephemeral per-process CSPRNG secret (`crypto.randomBytes(32)`) if unset locally so `/api/auth/*` and `/api/notes` return clean `200`/`401` instead of HTTP `500 NO_SECRET`.
- **`/api/keyword/*` & `/api/notes`:** Isolated by `ownerType` (`'keyword'` via `keywordHash` vs user notes via `session.user.id` and `ownerType: { $ne: 'keyword' }`).

---

## 6. End-to-End Execution Flows

### 6.1 6-Minute Temporary IP Note Flow
```text
User clicks "Temp 6m Note" (Welcome / Sidebar / WorkspaceModal)
  └─> connectTempWorkspace() -> GET /api/temp/notes
        ├─> Server extracts & hashes client IP (extractClientIp -> hashClientIp)
        ├─> Purges expired docs (expiresAt <= now) in MongoDB or temp-server memory
        └─> Auto-creates initial 6-min note if empty -> returns notes + expiresAt
              └─> TempCountdown ticks every 1s; at 00:00 pruneExpiredTempNotes() removes expired notes
```

### 6.2 Image Paste, Markdown & LaTeX Flow
```text
User pastes screenshot / Markdown or types $...$ / $$...$$ inside Editor or Floating window
  ├─> Image file in clipboard -> fileToCompressedDataUrl() -> editor.setImage({ src })
  ├─> Plain Markdown text -> looksLikeMarkdown() -> markdownToHtml() -> editor.insertContent()
  ├─> $latex$ or $$latex$$ -> InlineMath / BlockMath InputRule -> KaTeX NodeView render
  └─> MD toggle button -> htmlToMarkdown() <-> markdownToHtml() -> updateAndSyncNote()
```

---

## 7. Known Edge Cases & Quick Extension Guide

### 7.1 Edge Cases to Keep in Mind
- **Temporary IP scope on shared networks:** Users behind the same public NAT/Wi-Fi share the same public IP hash for 6 minutes; UI warnings advise against storing sensitive secrets in Temporary or Keyword spaces.
- **Image payload size:** `fileToCompressedDataUrl()` compresses images > 140 KB via `<canvas>` to WebP/JPEG (`maxWidth: 1200`), keeping `localStorage` (~5 MB quota) and MongoDB document limits safe. Very large pastes of many high-res photos in `localStorage`-only mode should periodically move to an account or be trimmed.
- **Google OAuth requires env vars:** `WorkspaceModal` checks `getProviders()` and disables Google login gracefully if `GOOGLE_ID`/`GOOGLE_SECRET` are unset.
- **Next.js SSR safety:** All `useEditor` calls set `immediatelyRender: false`, and theme/PiP detection uses `useSyncExternalStore`.

### 7.2 Where to Implement Future Changes

| Target Feature | Exact File(s) to Update |
|---|---|
| Adjust 6-minute TTL duration | Update `TEMP_NOTE_TTL_MS` in `src/lib/temp-server.ts` (shared by both MongoDB and memory fallback). |
| Add new TipTap extension or formatting button | Add extension to `createNoteExtensions()` in `src/lib/editorExtensions.ts`, wire buttons in `Editor.tsx` (`EditorToolbar`) and `FloatingToolbar.tsx`. |
| Adjust image compression dimensions/quality | Update `MAX_INLINE_BYTES`, `MAX_DIMENSION`, or quality in `src/lib/imageHelper.ts`. |
| Customize Markdown or LaTeX syntax | Update `markdownToHtml()` / `looksLikeMarkdown()` in `src/lib/markdownHelper.ts`, `htmlToMarkdown()` in `src/lib/exporter.ts`, or input rules in `src/lib/mathExtension.tsx`. |
| Customize floating widget UI or PiP behavior | `src/lib/floating.ts`, `src/components/FloatingDock.tsx`, `src/components/FloatingPiPContent.tsx`, `src/app/floating/page.tsx`, `src/components/FloatingMiniPad.tsx`. |
