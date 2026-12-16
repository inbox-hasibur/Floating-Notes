# FloatingNote - Codebase Map & Technical Reference

This document is the single-file technical reference for **FloatingNote**. Providing this file alone to a developer or AI assistant exposes the full directory layout, module dependencies, client/server logic, storage contracts, data flows, and exact extension points needed to diagnose bugs or implement new features.

---

## 1. Project File Tree

```text
Floating-Notes/
├── .github/workflows/
│   └── android-apk.yml                        # GitHub Actions CI building signed FloatingNote-Android.apk + rolling android-latest release
├── .gitignore                                 # Ignores node_modules/, .next/, out/, build/, android build caches/*.apk, .env*, .vercel
├── AGENTS.md                                  # Mandatory post-change docs sync, codebase map update, verification & commit rules
├── android/
│   ├── build.gradle.kts                       # Root Android Gradle plugins (AGP 8.7.2, Kotlin 2.0.21)
│   ├── gradle.properties                      # AndroidX + official Kotlin code style + Gradle JVM heap config
│   ├── settings.gradle.kts                    # Root project "FloatingNote", Google/MavenCentral repositories & :app module include
│   └── app/
│       ├── build.gradle.kts                   # com.incodebd.floatnote, SDK 26..34 (compileSdk 35, v1.0.4), JDK 17, debug/env release signing, ProGuard rules
│       ├── proguard-rules.pro                 # Preserves @JavascriptInterface MainActivity$FloatNoteBridge methods
│       └── src/main/
│           ├── AndroidManifest.xml            # INTERNET, SYSTEM_ALERT_WINDOW, FOREGROUND_SERVICE_SPECIAL_USE, POST_NOTIFICATIONS, MainActivity, FloatingOverlayService
│           ├── java/com/incodebd/floatnote/
│           │   ├── MainActivity.kt            # WebView host (floatingnote.vercel.app) + physical safe-area spacers + SharedPreferences theme sync + AndroidFloatBridge JS interface + file chooser + overlay/notification permission flow
│           │   └── FloatingOverlayService.kt  # SYSTEM_ALERT_WINDOW foreground overlay service: shadowless 10dp clipped card + header theme toggle + capsule <-> resizable WebView card + status_bar_height clamp + dynamic IME focus
│           └── res/
│               ├── drawable/*.xml             # bg_capsule_pill, bg_overlay_card (10dp), ic_float_note, ic_float_note_dark, ic_theme_moon, ic_theme_sun, ic_notification, ic_launcher_foreground (compact centered emblem)
│               ├── layout/*.xml               # activity_main.xml (physical safe-area spacer LinearLayout + permission banner), layout_floating_overlay.xml (header Light/Dark toggle + Type/Pass + shadowless card)
│               ├── mipmap-anydpi-v26/*.xml    # White-bg black-logo adaptive launcher icons
│               └── values*/*.xml              # colors.xml (#FAFAFA light monochrome), strings.xml (FloatingNote), themes.xml + values-v35 opt-out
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
│   ├── apple-touch-icon.png                   # 180x180 iOS Safari Home Screen icon
│   ├── icon-192.png                           # 192x192 Android WebAPK standard PWA icon
│   ├── icon-512.png                           # 512x512 Android WebAPK splash PWA icon
│   ├── icon-maskable-512.png                  # 512x512 Android adaptive maskable icon (safe zone)
│   ├── icon.svg                               # Monochrome overlapping Copy/Layers PWA & favicon badge
│   ├── llms.txt                               # GEO / AI search factual specification (llmstxt.org format)
│   ├── manifest.json                          # Full WebAPK PWA manifest (PNG+SVG icons, window-controls-overlay, standalone)
│   ├── preview.png                            # Rounded 2x Dark-Mode UI showcase screenshot (OpenGraph + README.md)
│   ├── sw.js                                  # Lightweight PWA service worker for standalone WebAPK installability & shell offline resilience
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
    │   ├── globals.css                        # Tailwind v4 import, Light/Dark CSS tokens, safe-area & --wco-top vars, .pwa-drag-region, .ProseMirror (img, a, KaTeX)
    │   ├── layout.tsx                         # Root server layout: SEO Metadata, JSON-LD @graph (IncodeBD + FAQPage), KaTeX CSS, Theme/Auth
    │   ├── page.tsx                           # Home ("/") shell: WorkspaceCoordinator + Sidebar + Editor + WorkspaceModal + FloatingMiniPad
    │   ├── robots.ts                          # Dynamic /robots.txt allowing crawlers & AI bots on / and /guide, disallowing /api & /floating
    │   └── sitemap.ts                         # Dynamic /sitemap.xml driven by SITE_URL (/ and /guide)
    │
    ├── components/
    │   ├── AuthProvider.tsx                   # Client NextAuth <SessionProvider refetchInterval={300}> wrapper
    │   ├── Editor.tsx                         # Main writing canvas: Rich / Raw MD toggle, group selector, Image/LaTeX/Export, live PiP sync
    │   ├── FloatingDock.tsx                   # Unified Float/Dock (Layers), Pin-on-top promotion & multi-window popup coordinator
    │   ├── FloatingMiniPad.tsx                # Interactive mobile/fallback draggable & resizable mini-pad editor
    │   ├── FloatingPiPContent.tsx             # Single-layer Document PiP portal (inline title, hover Pin/T/Copy pills, 0ms sync)
    │   ├── FloatingToolbar.tsx                # Shared compact monochrome formatting toolbar across PiP, /floating & MiniPad
    │   ├── FontHeadingControls.tsx            # Shared Word-style Normal/H1-H6 heading dropdown & editable px Font Size combobox
    │   ├── MobileFloatModal.tsx               # Mobile PWA install prompt, Clean Pop-up Canvas (/floating) launcher & Android Pop-up View guide
    │   ├── Sidebar.tsx                        # Edge-style named/colored groups, drag-drop sorting, multi-window & PWA install bar
    │   ├── ThemeProvider.tsx                  # Client next-themes provider (defaultTheme="light") + ThemeSyncObserver (Android bridge, floatnote-theme-sync, BroadcastChannel)
    │   ├── WorkspaceCoordinator.tsx           # Hydrates Account, Keyword, or background IP guest notes on mount / session changes
    │   └── WorkspaceModal.tsx                 # Monochromatic 3-tab Access modal: Keyword (No Password), Email Login/Register, Google OAuth
    │
    ├── lib/
    │   ├── auth.ts                            # Server getAuthOptions(), isGoogleAuthEnabled(), resolveAuthSecret()
    │   ├── core.test.ts                       # Node built-in test suite (keyword, H1-H6 markdown/math/exporter, temp IP, mapper, store)
    │   ├── db/
    │   │   ├── mongodb.ts                     # Cached Mongoose connection helper dbConnect() using process.env.MONGODB_URI
    │   │   └── mongodbClient.ts               # Cached MongoClient promise helper getClientPromise() for adapter & raw auth queries
    │   ├── editorExtensions.ts                # Shared extensions: H1-H6, TextStyle, FontSize, ResizableImage, InlineMath, BlockMath + paste/drop
    │   ├── exporter.ts                        # htmlToMarkdown(), htmlToPlainText(), wrapHtml() supporting H1-H6, images & LaTeX
    │   ├── floating.ts                        # Document PiP launcher (disallowReturnToOpener + <base> DOM stylesheet cloning), popup fallback, BroadcastChannel
    │   ├── imageExtension.tsx                 # Custom TipTap ResizableImage NodeView (drag-resize grip, 25%/50%/100% presets, × delete button)
    │   ├── imageHelper.ts                     # extractImageFiles() & client canvas image compressor fileToCompressedDataUrl()
    │   ├── keyword.ts                         # Isomorphic keyword normalization, validation, strength scoring & random generator
    │   ├── keyword-server.ts                  # Server SHA-256 keyword hashing & request cookie/header extractor
    │   ├── markdownHelper.ts                  # looksLikeMarkdown() & markdownToHtml() supporting code blocks, images, links & LaTeX
    │   ├── mathExtension.tsx                  # Custom TipTap InlineMath ($...$) and BlockMath ($$...$$) nodes with click-to-edit KaTeX views
    │   ├── migrate.ts                         # Client cloud REST wrappers for Account (/api/notes), Keyword (/api/keyword/*), & Guest Temp (/api/temp/notes)
    │   ├── note-mapper.ts                     # Shared server note serializer, ObjectId validator & partial patch builder
    │   ├── noteColors.ts                      # Shared 6-color note accent palette & hex lookup helper
    │   ├── pwa.ts                             # Shared Service Worker registrar, beforeinstallprompt capture & usePwaStatus() hook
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
| **Editor, Images & Math** | TipTap `^3.27.1` (`StarterKit` H1–H6, `TextStyle`, `FontSize`, `Placeholder`, `Underline`, `ResizableImage`), custom `InlineMath`/`BlockMath`, `katex` `^0.16.21` |
| **Floating & PWA Engine** | `Document Picture-in-Picture API`, `BroadcastChannel`, PWA `beforeinstallprompt` & `window-controls-overlay` |
| **State & Sync** | Zustand `^5.0.14` (`persist` with `partialize` -> `'floating-notes-storage'`), 0ms store + `800ms` debounced server sync |
| **Auth & DB** | `next-auth` `^4.24.14`, `@auth/mongodb-adapter` `^3.11.2`, `bcryptjs` `^3.0.3`, `mongodb` `^6.10.0`, `mongoose` `^9.7.2` + `temp-server.ts` memory fallback |
| **Env Vars** | `MONGODB_URI`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, optional `GOOGLE_ID` & `GOOGLE_SECRET` (`.env.local` locally / Vercel dashboard) |
| **Verification** | `npm.cmd test` (`node --test src/lib/core.test.ts`), `npx.cmd tsc --noEmit`, `npm.cmd run lint`, `npm.cmd run build` |

---

## 3. Visual Architecture & Live Sync Flow

```mermaid
flowchart TD
    BrowserMain["Main Workspace (src/app/page.tsx)"]
    PiPWindow["Single-Layer Document PiP\n(createPortal -> FloatingPiPContent)"]
    MobileMiniPad["Mobile In-App MiniPad\n(FloatingMiniPad.tsx)"]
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
| `src/components/Sidebar.tsx` | `useNoteStore`, `exporter`, `floating`, `markdownHelper`, `noteColors`, `pwa`, `workspaceActions` | `next-auth/react` (`useSession`, `signOut`), `next-themes`, `File.text()` | `src/app/page.tsx` |
| `src/components/Editor.tsx` | `useNoteStore`, `noteColors`, `exporter`, `imageHelper`, `markdownHelper`, `editorExtensions`, `floating`, `workspaceActions`, `FloatingDock`, `FontHeadingControls` | `@tiptap/react`, `navigator.clipboard`, `document.hasFocus()` | `src/app/page.tsx` |
| `src/components/FloatingDock.tsx` | `useNoteStore`, `floating`, `FloatingPiPContent`, `MobileFloatModal` | `react-dom` (`createPortal`), `useSyncExternalStore`, `BroadcastChannel` | `src/components/Editor.tsx` |
| `src/components/MobileFloatModal.tsx` | `pwa`, `site` | `react-dom` (`createPortal`), `next/navigation`, `usePwaStatus`, `promptPwaInstall` | `FloatingDock.tsx` |
| `src/lib/pwa.ts` | None | `navigator.serviceWorker`, `beforeinstallprompt`, `matchMedia` | `Sidebar.tsx`, `MobileFloatModal.tsx` |
| `src/components/FloatingPiPContent.tsx` | `useNoteStore`, `editorExtensions`, `exporter`, `imageHelper`, `noteColors`, `workspaceActions`, `FloatingToolbar` | `@tiptap/react`, `pipWindow.document.hasFocus()` | `FloatingDock.tsx` |
| `src/components/FloatingMiniPad.tsx` | `useNoteStore`, `editorExtensions`, `exporter`, `imageHelper`, `noteColors`, `workspaceActions`, `FloatingToolbar` | `@tiptap/react`, `PointerEvent` drag/resize | `src/app/page.tsx` |
| `src/components/FloatingToolbar.tsx` | `FontHeadingControls` | `@tiptap/react`, `lucide-react` | `FloatingPiPContent`, `floating/page`, `FloatingMiniPad` |
| `src/components/FontHeadingControls.tsx` | `editorExtensions` (`HEADING_LEVELS`, `FONT_SIZE_PRESETS`) | `@tiptap/react` | `Editor`, `FloatingToolbar` |
| `src/app/floating/page.tsx` | `floating`, `editorExtensions`, `exporter`, `imageHelper`, `migrate`, `noteColors`, `FloatingToolbar` | `@tiptap/react`, `localStorage`, `BroadcastChannel`, `document.hasFocus()` | `/floating` popup window |
| `src/lib/imageExtension.tsx` | None | `@tiptap/extension-image`, `@tiptap/react` (`ReactNodeViewRenderer`) | `editorExtensions.ts` |
| `src/lib/editorExtensions.ts` | `imageExtension`, `mathExtension`, `imageHelper`, `markdownHelper` | `@tiptap/starter-kit`, `extension-text-style`, `placeholder`, `underline` | `Editor`, `FloatingPiPContent`, `FloatingMiniPad`, `floating/page` |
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

### 5.3 Advanced Editor: Images, Word Formatting, Markdown & LaTeX (`imageHelper.ts`, `imageExtension.tsx`, `FontHeadingControls.tsx`, `markdownHelper.ts`, `mathExtension.tsx`, `editorExtensions.ts`)
- **`imageHelper.ts` & `imageExtension.tsx`:** `fileToCompressedDataUrl()` compresses screenshots/dropped photos above 140 KB; `ResizableImage` wraps TipTap images in an interactive `NodeViewWrapper` with bottom-right drag-to-resize grip, `25%` / `50%` / `100%` quick presets, and a `×` remove button (`width` attribute persisted in HTML).
- **`FontHeadingControls.tsx`:** Word-style `Normal / H1–H6` heading selector + editable pixel **Font Size** input & presets backed by `@tiptap/extension-text-style` (`TextStyle` + `FontSize`), shared between `Editor.tsx` and `FloatingToolbar.tsx`.
- **`markdownHelper.ts`:** `looksLikeMarkdown()` + `markdownToHtml()` supporting `H1–H6`, lists, code blocks, images, links, `$inline$` & `$$block$$` math.
- **`mathExtension.tsx`:** `InlineMath` (`$...$` InputRule) and `BlockMath` (`$$...$$` InputRule) rendered with `katex.renderToString` and click-to-edit NodeViews.
- **`editorExtensions.ts`:** `createNoteExtensions()`, `HEADING_LEVELS`, `FONT_SIZE_PRESETS`, `handleRichPaste()`, `handleRichDrop()`.
- **`exporter.ts`:** `htmlToMarkdown()`, `htmlToPlainText()`, `wrapHtml()`, preserving H1–H6 headings, images, and LaTeX syntax cleanly.

### 5.4 Single-Layer Floating Surfaces, Pin/Unpin, Multi-Window & Mobile MiniPad (`floating.ts`, `FloatingDock.tsx`, `FloatingPiPContent.tsx`, `FloatingMiniPad.tsx`, `floating/page.tsx`)
- **`FloatingDock.tsx`:** Single **`Float`** (`Layers` icon) / **`Dock`** (or **`Dock (N)`** when multiple windows are active) primary control. Desktop Chromium opens Document PiP (`350x270`, `disallowReturnToOpener: true`, cloning `<link>`/`<style>` nodes and `body.className` via `copyStylesToWindow()`); non-PiP desktop browsers open `/floating`; mobile viewports toggle the interactive draggable/resizable `FloatingMiniPad.tsx` inside the viewport. Tracks multi-window `/floating` popups via `openPopupsRef` + `openPopupIds`, and surfaces a 1-click **"Pin on top"** pill whenever a popup broadcasts `'request-repin'`.
- **Pin / Unpin Handoff (`PiP` <-> `/floating`):** `FloatingPiPContent.tsx` renders an inline `Pin` pill beside `T` and `Copy`; clicking **Unpin** captures PiP bounds (`innerWidth`, `innerHeight`, `screenX`, `screenY`), opens `/floating?noteId=...` as an unpinned OS popup window (no focus-stealing interval), and closes PiP. Inside `/floating/page.tsx`, clicking `Pin` emits `'request-repin'` over `BroadcastChannel`, triggering **"Pin on top"** promotion in `FloatingDock.tsx` which also broadcasts `'close-popup'` once promoted.
- **2+ Floating Windows & Zero-Loop Sync:** Desktop users can keep Document PiP open alongside multiple `/floating?noteId=...` windows (launched via `FloatingDock` or `Sidebar.tsx` card hover `ExternalLink` button). `workspaceActions.ts` (`updateAndSyncNote`) and `/floating/page.tsx` broadcast `'note-updated'` over `'floatnote-sync'`, while `Editor.tsx` (`applyIncoming`) updates any `noteId` in `useNoteStore` immediately and scopes DOM editor replacement via `document.hasFocus()` + `{ emitUpdate: false }`.
- **No Redundant Mid Header Layer:** `FloatingPiPContent.tsx` and `/floating/page.tsx` omit any secondary `34px` header strip (`⋮⋮`, border line, duplicate `X`). The editable title (`● Title`) and hover-only action pills (`< >`, `Pin`, `T`, `Copy`) sit inside the top of the note canvas directly below the browser's single top origin strip, with `FloatingToolbar` collapsed by default until `T` is toggled.
- **Android Native Bridge & Overlay Mode (`src/lib/floating.ts`, `FloatingDock.tsx`, `/floating/page.tsx`, `android/`):** `MainActivity.kt` exposes `window.AndroidFloatBridge` (`openFloatingNote`, `closeFloatingNote`, `hasOverlayPermission`, `requestOverlayPermission`, `setThemeMode`). When detected, `FloatingDock.tsx` bypasses the PWA sheet and immediately triggers Android's `SYSTEM_ALERT_WINDOW` permission flow or starts `FloatingOverlayService.kt` (`FOREGROUND_SERVICE_SPECIAL_USE`). The service renders `/floating?noteId=...&android=1` (with an inline note-switcher `<select>` and `+ New` action) inside a draggable, shadowless `10dp` border card (`cardInner` `9dp` concentric outline + bottom-clipped WebView) with a header Light/Dark toggle (`btnThemeToggle` beside `Type`/`Pass`), automatic `FLAG_NOT_FOCUSABLE` outside-touch pass-through, and a collapsible monochrome FIFA-style capsule bubble (`capsulePill`). Light/Dark selection stays synced across `FloatingOverlayService`, `MainActivity` (`floatnote_prefs` `is_dark`), `ThemeSyncObserver`, `FloatingPiPContent`, `/floating`, and `Sidebar`.
- **Unified Mobile & Native APK Flow (`MobileFloatModal.tsx`, `Sidebar.tsx`, `src/lib/pwa.ts`, `FloatingMiniPad.tsx`, `/floating/page.tsx`):** On Android mobile browsers, `Sidebar.tsx` offers a direct `Download APK` (`SITE_APK_DOWNLOAD_URL`, `download="FloatingNote-Android.apk"`) link instead of prompting PWA install first (and hides install bars once inside `AndroidFloatBridge`), while desktop Chrome/Edge still sees `Install Desktop App` (`beforeinstallprompt`). `MainActivity.kt` prompts once for `SYSTEM_ALERT_WINDOW` on first launch and auto-launches overlays once granted. Tapping `Float` in mobile browsers opens `MobileFloatModal` with direct APK download + `Clean Pop-up Canvas` (`/floating?noteId=...&mobile=1`) + optional in-app `FloatingMiniPad`.

### 5.5 Auth & Keyword APIs (`auth.ts`, `mongodbClient.ts`, `/api/keyword/*`, `/api/notes`, `/api/register`, `WorkspaceModal.tsx`)
- **`src/lib/auth.ts` & `src/lib/db/mongodbClient.ts`:** `resolveAuthSecret()` uses `NEXTAUTH_SECRET` / `AUTH_SECRET` (mandatory on Vercel serverless across separate lambdas) or ephemeral local CSPRNG fallback; `mongodb.ts` and `mongodbClient.ts` apply `serverSelectionTimeoutMS: 5000` and clear failed connection promises so cold-start Atlas timeouts recover automatically. `CredentialsProvider.authorize`, `/api/register`, and `/api/keyword/session` return explicit configuration/connection messages instead of masking DB failures, while `WorkspaceCoordinator.tsx` + `WorkspaceModal.tsx` auto-open and map NextAuth `?error=` callbacks.

---

## 6. End-to-End Execution Flows

### 6.1 Desktop & Mobile Floating Matrix
```text
Click "Float" in Editor (FloatingDock.tsx)
  ├─> Android Native App (window.AndroidFloatBridge):
  │     Checks Settings.canDrawOverlays -> launches FloatingOverlayService over any Android app (/floating?android=1)
  ├─> Desktop Chromium (documentPictureInPicture):
  │     Opens OS Always-on-Top PiP -> Single-layer FloatingPiPContent (0ms Zustand sync)
  ├─> Desktop Non-PiP (Firefox / older browsers):
  │     Opens /floating popup -> BroadcastChannel + localStorage sync
  └─> Mobile Web / Popup Blocked:
        Opens MobileFloatModal -> Download Android APK (.apk) OR WebAPK PWA + Clean Pop-up Canvas (/floating?noteId=...&mobile=1)
```

---

## 7. Known Edge Cases & Quick Extension Guide

### 7.1 Browser Platform Limits (Documented Architectural Facts)
- **Chromium Origin Strip on Document PiP (and Wasm Reality):** Chrome and Edge enforce an OS-level origin strip (`https://floating-notes.vercel.app`) on external `documentPictureInPicture` windows and popups for anti-phishing protection; browser JavaScript or WebAssembly (even compiled from Rust, C++, or C) executes inside the browser sandbox and cannot hide, shrink, or restyle that browser frame. Only an optional external native OS shell (e.g., a lightweight **Rust/Tauri WebView2** or **C++ WebView2** companion wrapper rendering `https://floating-notes.vercel.app`) can turn off OS window decorations (`decorations: false`) completely.
- **Mobile Cross-App Floating Constraint:** Mobile browsers (Chrome Android, Samsung Internet, Safari iOS) do not implement `Document Picture-in-Picture`, and Android `<video>` PiP is strictly read-only. For full 1-tap floating cards and collapsible bubbles on top of any Android app with live typing, use the companion **Android APK (`android/`)** using official `SYSTEM_ALERT_WINDOW`; for zero-install browser use, install the WebAPK and launch `/floating?mobile=1` in Android **Pop-up view**.
- **PWA Desktop App Mode & WCO Window Dragging:** Installing via Chrome/Edge ("Install page as app") launches the main app using `window-controls-overlay` / `standalone` without the main browser address bar; `.pwa-drag-region` (`-webkit-app-region: drag`) across the Sidebar header, empty-state top drag strip, and `--wco-top` (`env(titlebar-area-height, 0px)`) padded `Editor` header enables native OS window dragging with `.pwa-no-drag` interactive exclusions.

### 7.2 Where to Implement Future Changes

| Target Feature | Exact File(s) to Update |
|---|---|
| Adjust IP temporary backup TTL | Update `TEMP_NOTE_TTL_MS` in `src/lib/temp-server.ts`. |
| Add TipTap extension, heading levels, or toolbar control | `src/lib/editorExtensions.ts`, `src/components/FontHeadingControls.tsx`, `src/components/Editor.tsx`, `src/components/FloatingToolbar.tsx`. |
| Customize image resize presets or node view | `src/lib/imageExtension.tsx`. |
| Customize PiP or MiniPad layout | `src/lib/floating.ts`, `src/components/FloatingDock.tsx`, `src/components/FloatingPiPContent.tsx`, `src/components/FloatingMiniPad.tsx`, `src/app/floating/page.tsx`. |
| Customize sidebar grouping or drag-sort behavior | `src/store/useNoteStore.ts`, `src/components/Sidebar.tsx`, `src/lib/workspaceActions.ts`, `src/lib/note-mapper.ts`, `src/models/Note.ts`. |
| Restyle Access / Quick-Access modal | `src/components/WorkspaceModal.tsx` and tokens in `src/app/globals.css`. |
