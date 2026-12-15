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
│   ├── about_project.md                       # Problem, pure-web vs native rationale, tech stack, architecture & DB overview
│   ├── backlog.md                             # SRS requirements checklist, module backlog & Sprint 1-11 tracker
│   ├── ChangeLog.md                           # Chronological changelog across sprints
│   └── codebase_map.md                        # This file (auto-regenerated after code/schema/route changes)
│
├── public/
│   ├── icon.svg                               # Monochrome overlapping Copy/Layers PWA & favicon badge
│   ├── llms.txt                               # GEO / AI search factual specification (llmstxt.org format)
│   ├── manifest.json                          # PWA manifest (#09090b monochrome, window-controls-overlay, standalone)
│   ├── preview.png                            # Live UI showcase screenshot (OpenGraph + README.md)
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
    │   │   ├── layout.tsx                     # Sets robots noindex/nofollow for detached /floating popup frame
    │   │   └── page.tsx                       # Desktop popup fallback editor (single-layer canvas, /floating?noteId=...&title=...)
    │   ├── guide/
    │   │   └── page.tsx                       # Static SSR SEO/GEO Guide, comparison matrix & FAQ page (/guide)
    │   ├── favicon.ico                        # Fallback favicon
    │   ├── globals.css                        # Tailwind v4 import, Light/Dark CSS tokens, .no-scrollbar, .ProseMirror (img, a, KaTeX)
    │   ├── layout.tsx                         # Root server layout: SEO Metadata, JSON-LD @graph (IncodeBD + FAQPage), KaTeX CSS, Theme/Auth
    │   ├── page.tsx                           # Home ("/") shell: WorkspaceCoordinator + Sidebar + Editor + WorkspaceModal + FloatingMiniPad
    │   ├── robots.ts                          # Dynamic /robots.txt allowing crawlers & AI bots on / and /guide, disallowing /api & /floating
    │   └── sitemap.ts                         # Dynamic /sitemap.xml driven by SITE_URL (/ and /guide)
    │
    ├── components/
    │   ├── AuthProvider.tsx                   # Client NextAuth <SessionProvider refetchInterval={300}> wrapper
    │   ├── Editor.tsx                         # Main writing canvas: Rich / Raw MD toggle, group selector, Image/LaTeX/Export, live PiP sync
    │   ├── FloatingDock.tsx                   # Unified Float/Dock (Layers), Pin-on-top promotion & multi-window popup coordinator
    │   ├── FloatingMiniPad.tsx                # Mobile / popup-blocked interactive card + Canvas-to-Video PiP ("Pin Over Apps") trigger
    │   ├── FloatingPiPContent.tsx             # Single-layer Document PiP portal (inline title, hover Pin/T/Copy pills, 0ms sync)
    │   ├── FloatingToolbar.tsx                # Shared compact monochromatic formatting toolbar across PiP, /floating popup, and FloatingMiniPad
    │   ├── Sidebar.tsx                        # Responsive drawer/rail: Edge-style named/colored group pills, right-click & drag-drop sorting, multi-window launch
    │   ├── ThemeProvider.tsx                  # Client next-themes provider (attribute="class", defaultTheme="dark", enableSystem=false)
    │   ├── WorkspaceCoordinator.tsx           # Hydrates Account, Keyword, or background IP guest notes on mount / session changes
    │   └── WorkspaceModal.tsx                 # Monochromatic 3-tab Access modal: Keyword (No Password), Email Login/Register, Google OAuth
    │
    ├── lib/
    │   ├── auth.ts                            # Server getAuthOptions(), isGoogleAuthEnabled(), resolveAuthSecret()
    │   ├── canvasPiP.ts                       # Mobile Canvas-to-Video PiP stream engine for floating read-only notes over other phone apps
    │   ├── core.test.ts                       # Node built-in test suite (keyword, markdown/math/exporter, temp IP store, mapper, store)
    │   ├── db/
    │   │   ├── mongodb.ts                     # Cached Mongoose connection helper dbConnect() using process.env.MONGODB_URI
    │   │   └── mongodbClient.ts               # Cached MongoClient promise helper getClientPromise() for adapter & raw auth queries
    │   ├── editorExtensions.ts                # Shared createNoteExtensions(), handleRichPaste(), handleRichDrop() (images + Markdown + LaTeX)
    │   ├── exporter.ts                        # htmlToMarkdown(), htmlToPlainText(), wrapHtml(), exportAsMarkdown/PlainText/Html (image & LaTeX aware)
    │   ├── floating.ts                        # Document PiP launcher (disallowReturnToOpener + <base> DOM stylesheet cloning), popup fallback, BroadcastChannel
    │   ├── imageHelper.ts                     # extractImageFiles() & client canvas image compressor fileToCompressedDataUrl()
    │   ├── keyword.ts                         # Isomorphic keyword normalization, validation, strength scoring & random generator
    │   ├── keyword-server.ts                  # Server SHA-256 keyword hashing & request cookie/header extractor
    │   ├── markdownHelper.ts                  # looksLikeMarkdown() & markdownToHtml() supporting code blocks, images, links & LaTeX
    │   ├── mathExtension.tsx                  # Custom TipTap InlineMath ($...$) and BlockMath ($$...$$) nodes with click-to-edit KaTeX views
    │   ├── migrate.ts                         # Client cloud REST wrappers for Account (/api/notes), Keyword (/api/keyword/*), & Guest Temp (/api/temp/notes)
    │   ├── note-mapper.ts                     # Shared server note serializer, ObjectId validator & partial patch builder
    │   ├── noteColors.ts                      # Shared 6-color note accent palette & hex lookup helper
    │   ├── site.ts                            # Centralized SEO/GEO constants, domain switcher (NEXT_PUBLIC_SITE_URL) & IncodeBD credit
    │   ├── temp-server.ts                     # Client IP extraction, SHA-256 hashing, 6-min TTL constants & in-memory fallback store
    │   └── workspaceActions.ts                # Unified imperative store+cloud actions (0ms Zustand updates + debounced remote sync + guest merge)
    │
    ├── models/
    │   ├── Note.ts                            # Mongoose Note schema (ownerType, userId, keywordHash, ipHash, group, sortOrder, expiresAt TTL)
    │   └── User.ts                            # Mongoose User schema (name, email unique/lowercase, password select:false, image, emailVerified)
    │
    ├── store/
    │   └── useNoteStore.ts                    # Zustand partialized store ("floating-notes-storage"): notes[], groups[], groupColors{}, collapsedGroups[], activeNoteId, searchQuery, workspaceMode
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
| **Floating & Mobile PiP** | `Document Picture-in-Picture API`, `BroadcastChannel`, `HTMLCanvasElement.captureStream()` -> `<video>.requestPictureInPicture()` (`src/lib/canvasPiP.ts`), PWA `window-controls-overlay` |
| **State & Sync** | Zustand `^5.0.14` (`persist` with `partialize` -> `'floating-notes-storage'`), 0ms store + `800ms` debounced server sync |
| **Auth & DB** | `next-auth` `^4.24.14`, `@auth/mongodb-adapter` `^3.11.2`, `bcryptjs` `^3.0.3`, `mongodb` `^6.10.0`, `mongoose` `^9.7.2` + `temp-server.ts` memory fallback |
| **Env Vars** | `MONGODB_URI`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, optional `GOOGLE_ID` & `GOOGLE_SECRET` (see `.env.example`) |
| **Verification** | `npm.cmd test` (`node --test src/lib/core.test.ts`), `npx.cmd tsc --noEmit`, `npm.cmd run lint`, `npm.cmd run build` |

---

## 3. Visual Architecture & Live Sync Flow

```mermaid
flowchart TD
    BrowserMain["Main Workspace (src/app/page.tsx)"]
    PiPWindow["Single-Layer Document PiP\n(createPortal -> FloatingPiPContent)"]
    MobileMiniPad["Mobile/Fallback MiniPad\n(FloatingMiniPad.tsx)"]
    MobileVideoPiP["Mobile Cross-App Video PiP\n(canvasPiP.ts -> video.requestPictureInPicture)"]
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
    MobileMiniPad <--> Store
    MobileMiniPad --> MobileVideoPiP
    PopupWindow <--> LocalStore
    PopupWindow <--> BChannel
    BrowserMain <--> BChannel
    Store <--> LocalStore

    BrowserMain --> EditorExt
    PiPWindow --> EditorExt
    MobileMiniPad --> EditorExt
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
| `src/components/Sidebar.tsx` | `useNoteStore`, `exporter`, `floating`, `markdownHelper`, `noteColors`, `workspaceActions` | `next-auth/react`, `next-themes`, `File.text()` | `src/app/page.tsx` |
| `src/components/Editor.tsx` | `useNoteStore`, `noteColors`, `exporter`, `imageHelper`, `markdownHelper`, `editorExtensions`, `floating`, `workspaceActions`, `FloatingDock` | `@tiptap/react`, `navigator.clipboard`, `document.hasFocus()` | `src/app/page.tsx` |
| `src/components/FloatingDock.tsx` | `useNoteStore`, `floating`, `FloatingPiPContent` | `react-dom` (`createPortal`), `useSyncExternalStore`, `BroadcastChannel` | `src/components/Editor.tsx` |
| `src/components/FloatingPiPContent.tsx` | `useNoteStore`, `editorExtensions`, `exporter`, `imageHelper`, `noteColors`, `workspaceActions`, `FloatingToolbar` | `@tiptap/react`, `pipWindow.document.hasFocus()` | `FloatingDock.tsx` |
| `src/components/FloatingMiniPad.tsx` | `useNoteStore`, `editorExtensions`, `exporter`, `imageHelper`, `noteColors`, `canvasPiP`, `workspaceActions`, `FloatingToolbar` | `@tiptap/react`, `PointerEvent` drag/resize, `next-themes` | `src/app/page.tsx` |
| `src/components/FloatingToolbar.tsx` | None | `@tiptap/react`, `lucide-react` | `FloatingPiPContent`, `floating/page`, `FloatingMiniPad` |
| `src/app/floating/page.tsx` | `floating`, `editorExtensions`, `exporter`, `imageHelper`, `migrate`, `noteColors`, `FloatingToolbar` | `@tiptap/react`, `localStorage`, `BroadcastChannel`, `document.hasFocus()` | `/floating` popup window |
| `src/lib/canvasPiP.ts` | None | `HTMLCanvasElement.captureStream`, `HTMLVideoElement.requestPictureInPicture` | `FloatingMiniPad.tsx` |
| `src/lib/editorExtensions.ts` | `mathExtension`, `imageHelper`, `markdownHelper` | `@tiptap/starter-kit`, `placeholder`, `underline`, `image` | `Editor`, `FloatingPiPContent`, `FloatingMiniPad`, `floating/page` |
| `src/lib/mathExtension.tsx` | None | `@tiptap/core`, `@tiptap/react`, `katex` | `editorExtensions.ts` |
| `src/lib/imageHelper.ts` | None | `FileReader`, `HTMLCanvasElement`, `Image` | `editorExtensions.ts`, `Editor`, `FloatingPiPContent`, `floating/page` |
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

### 5.1 State, Grouping, Ordering & Guest IP Persistence (`useNoteStore.ts`, `workspaceActions.ts`, `WorkspaceCoordinator.tsx`)
- **`WorkspaceMode`:** `'local' | 'keyword' | 'account'` (`local` is the seamless default guest mode).
- **Groups & Custom Drag-and-Drop Order (`useNoteStore.ts`):** Stores `groups[]`, `groupColors{}` (Edge-style capsule tint + left group rail color per group), `collapsedGroups[]`, and per-note `group` + `sortOrder` (`compareNotesOrder` sorts by `sortOrder ASC`, then `updatedAt DESC`). `reorderNote(draggedId, targetGroup, rawTargetIndex)` computes clean `0..N-1` `sortOrder` values inside the target group (or Ungrouped `""`) and re-normalizes source buckets cleanly on cross-group moves.
- **`workspaceActions.ts`:**
  - `getSyncTarget()`: returns `'account'` when signed in, `'keyword'` when keyword active, or `'temp'` (`/api/temp/notes`) silently when in guest `'local'` mode.
  - `updateAndSyncNote(id, updates, immediate = false)`: updates Zustand at **0ms** so floating windows and main editor reflect changes immediately, while debouncing remote `PUT`/`POST` (`800ms`). Recreates expired IP guest records silently on next edit.
  - `reorderNoteAndSync()`, `renameGroupAndSync()`, `deleteGroupAndSync()`: apply 0ms store updates and flush `group` / `sortOrder` batch updates (`flushGroupOrderBatch`) to the active backend.
  - `hydrateGuestTempWorkspace()`: runs on load in `'local'` mode, merging non-expired `/api/temp/notes` entries by `id` (keeping newer `updatedAt`) with `localStorage`.

### 5.2 IP-Scoped Server Temp Store (`temp-server.ts`, `/api/temp/notes`)
- **`TEMP_NOTE_TTL_MS`:** `360000` (6 minutes).
- **`extractClientIp(request)` & `hashClientIp(ip)`:** Reads `x-forwarded-for` / `x-real-ip` / `cf-connecting-ip`, normalizes localhost IPv6, hashes with SHA-256.
- **Storage Routing:** MongoDB `Note` (`ownerType: 'temp'`, `ipHash`, `expiresAt` TTL index) when `MONGODB_URI` is set, or `globalThis.__floatnoteTempStore` in-memory map when unset locally.

### 5.3 Advanced Editor: Images, Markdown & LaTeX (`imageHelper.ts`, `markdownHelper.ts`, `mathExtension.tsx`, `editorExtensions.ts`)
- **`imageHelper.ts`:** `extractImageFiles()` + `fileToCompressedDataUrl()` (canvas WebP/JPEG compression above 140 KB, max width 1200px).
- **`markdownHelper.ts`:** `looksLikeMarkdown()` + `markdownToHtml()` (headings, lists, code blocks, images, links, `$inline$` & `$$block$$` math).
- **`mathExtension.tsx`:** `InlineMath` (`$...$` InputRule) and `BlockMath` (`$$...$$` InputRule) rendered with `katex.renderToString` and click-to-edit NodeViews.
- **`editorExtensions.ts`:** `createNoteExtensions()`, `handleRichPaste()`, `handleRichDrop()`.
- **`exporter.ts`:** `htmlToMarkdown()`, `htmlToPlainText()`, `wrapHtml()`, preserving images and LaTeX syntax cleanly.

### 5.4 Single-Layer Floating Surfaces, Pin/Unpin, Multi-Window & Mobile Canvas PiP (`floating.ts`, `canvasPiP.ts`, `FloatingDock.tsx`, `FloatingPiPContent.tsx`, `FloatingMiniPad.tsx`, `floating/page.tsx`)
- **`FloatingDock.tsx`:** Single **`Float`** (`Layers` icon) / **`Dock`** (or **`Dock (N)`** when multiple windows are active) primary control. Desktop Chromium opens Document PiP (`350x270`, `disallowReturnToOpener: true`, cloning `<link>`/`<style>` nodes and `body.className` via `copyStylesToWindow()`); non-PiP desktop browsers open `/floating`; mobile viewports directly trigger `openGlobalCanvasPiP()` (`<video>` OS PiP outside Chrome) without spawning a duplicate in-page `FloatingMiniPad` when OS PiP succeeds (falling back to `FloatingMiniPad` only if OS Video PiP is unavailable/blocked). Tracks `videoPipActive` via `subscribeGlobalCanvasPiP`, multi-window `/floating` popups via `openPopupsRef` + `openPopupIds`, and surfaces a 1-click **"Pin on top"** pill whenever a popup broadcasts `'request-repin'`.
- **Pin / Unpin Handoff (`PiP` <-> `/floating`):** `FloatingPiPContent.tsx` renders an inline `Pin` pill beside `T` and `Copy`; clicking **Unpin** captures PiP bounds (`innerWidth`, `innerHeight`, `screenX`, `screenY`), opens `/floating?noteId=...` as an unpinned OS popup window (no focus-stealing interval), and closes PiP. Inside `/floating/page.tsx`, clicking `Pin` emits `'request-repin'` over `BroadcastChannel`, triggering **"Pin on top"** promotion in `FloatingDock.tsx` which also broadcasts `'close-popup'` once promoted.
- **2+ Floating Windows & Zero-Loop Sync:** Desktop users can keep Document PiP open alongside multiple `/floating?noteId=...` windows (launched via `FloatingDock` or `Sidebar.tsx` card hover `ExternalLink` button). `workspaceActions.ts` (`updateAndSyncNote`) and `/floating/page.tsx` broadcast `'note-updated'` over `'floatnote-sync'`, while `Editor.tsx` (`applyIncoming`) updates any `noteId` in `useNoteStore` immediately and scopes DOM editor replacement via `document.hasFocus()` + `{ emitUpdate: false }`.
- **No Redundant Mid Header Layer:** `FloatingPiPContent.tsx` and `/floating/page.tsx` omit any secondary `34px` header strip (`⋮⋮`, border line, duplicate `X`). The editable title (`● Title`) and hover-only action pills (`< >`, `Pin`, `T`, `Copy`) sit inside the top of the note canvas directly below the browser's single top origin strip, with `FloatingToolbar` collapsed by default until `T` is toggled.
- **`FloatingMiniPad.tsx` + `src/lib/canvasPiP.ts`:** Interactive draggable/resizable overlay for mobile/fallback viewports synced with the shared singleton OS `<video>` Picture-in-Picture session (`openGlobalCanvasPiP`, `updateGlobalCanvasPiP`, `closeGlobalCanvasPiP`, `subscribeGlobalCanvasPiP`), rendering notes onto a live `640x360` `<canvas>` stream (`requestFrame` + 1s heartbeat) so notes remain floating over other mobile apps while Chrome stays open in background.

### 5.5 Auth & Keyword APIs (`auth.ts`, `/api/keyword/*`, `/api/notes`, `/api/register`)
- **`src/lib/auth.ts`:** `resolveAuthSecret()` returns `NEXTAUTH_SECRET` / `AUTH_SECRET` or an ephemeral CSPRNG secret when unset locally so `/api/auth/*` and `/api/notes` return clean `200`/`401` instead of `500`.

---

## 6. End-to-End Execution Flows

### 6.1 Desktop & Mobile Floating Matrix
```text
Click "Float" in Editor (FloatingDock.tsx)
  ├─> Desktop Chromium (documentPictureInPicture):
  │     Opens OS Always-on-Top PiP -> Single-layer FloatingPiPContent (0ms Zustand sync)
  ├─> Desktop Non-PiP (Firefox / older browsers):
  │     Opens /floating popup -> BroadcastChannel + localStorage sync
  └─> Mobile / Popup Blocked:
        Single tap on Float -> triggers openGlobalCanvasPiP() (sole OS Video PiP window over other apps; live updates synced as you type in Chrome)
                          -> opens FloatingMiniPad ONLY if OS Video PiP is unsupported/blocked
```

---

## 7. Known Edge Cases & Quick Extension Guide

### 7.1 Browser Platform Limits (Documented Architectural Facts)
- **Chromium Origin Strip on Document PiP (and Wasm Reality):** Chrome and Edge enforce an OS-level origin strip (`https://floating-notes.vercel.app`) on external `documentPictureInPicture` windows and popups for anti-phishing protection; browser JavaScript or WebAssembly (even compiled from Rust, C++, or C) executes inside the browser sandbox and cannot hide, shrink, or restyle that browser frame. Only an optional external native OS shell (e.g., a lightweight **Rust/Tauri WebView2** or **C++ WebView2** companion wrapper rendering `https://floating-notes.vercel.app`) can turn off OS window decorations (`decorations: false`) completely.
- **Mobile Video PiP & Background Process Constraint:** Mobile OS `<video>` PiP (`canvasPiP.ts`) floats notes outside Chrome over other apps as long as Chrome stays alive in the background (without needing Android's `Display over other apps` permission, assuming OS Picture-in-Picture isn't disabled for Chrome in Android Settings). Swiping/closing Chrome completely terminates the web runtime, whereas Google Search's FIFA score uses a pre-installed Android system Google App overlay. Mobile Video PiP is also read-only; tapping back into Chrome edits text inside `FloatingMiniPad` or the main editor.
- **PWA Desktop App Mode:** Installing via Chrome/Edge ("Install page as app") launches the main app using `window-controls-overlay` / `standalone` without the main browser address bar.

### 7.2 Where to Implement Future Changes

| Target Feature | Exact File(s) to Update |
|---|---|
| Adjust IP temporary backup TTL | Update `TEMP_NOTE_TTL_MS` in `src/lib/temp-server.ts`. |
| Add TipTap extension or toolbar button | `src/lib/editorExtensions.ts`, `src/components/Editor.tsx`, `src/components/FloatingToolbar.tsx`. |
| Customize mobile Video PiP rendering | `drawNoteFrame()` / canvas dimensions in `src/lib/canvasPiP.ts`. |
| Customize PiP or MiniPad layout | `src/lib/floating.ts`, `src/components/FloatingDock.tsx`, `src/components/FloatingPiPContent.tsx`, `src/components/FloatingMiniPad.tsx`, `src/app/floating/page.tsx`. |
| Customize sidebar grouping or drag-sort behavior | `src/store/useNoteStore.ts`, `src/components/Sidebar.tsx`, `src/lib/workspaceActions.ts`, `src/lib/note-mapper.ts`, `src/models/Note.ts`. |
| Restyle Access / Quick-Access modal | `src/components/WorkspaceModal.tsx` and tokens in `src/app/globals.css`. |
