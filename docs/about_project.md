# Floating Notes (`FloatNote`) - Project Overview, Tech Stack & Architecture

**Live URL:** [https://floating-notes.vercel.app/](https://floating-notes.vercel.app/) | **Developed by:** [IncodeBD](https://github.com/inbox-hasibur)

Floating Notes (`FloatNote`) is a responsive, pure-web, local-first note-taking application built with Next.js 16, TipTap, KaTeX, Zustand, NextAuth v4, and MongoDB. Inspired by Windows Sticky Notes and live floating sports score capsules (like FIFA World Cup pinned scores), it keeps any note floating **Always on Top** across apps on desktop and mobile—without installing any `.exe` or native desktop binary—while offering instant reload-resilient temporary guest notes, zero-password **Keyword** spaces, **Email + Password**, and **Google OAuth**.

## 1. Problem Statement & Core Architecture Decisions

### The Problem
- **Browser Tab Trap:** Traditional web notes (such as Google Keep) stay trapped inside browser tabs instead of hovering over other applications, resizing freely, and remaining visible side-by-side.
- **Accidental Data Loss & Login Friction:** Many note platforms force Google login even for casual memos, while browser-only scratchpads risk losing notes across reloads/tabs.
- **Desktop vs. Mobile Floating Constraints:** On the open web, Chrome/Edge lock a thin security origin bar on external `Document Picture-in-Picture` windows (anti-phishing protection), while mobile browsers do not expose `Document Picture-in-Picture` or system-level Android overlays (unlike Google Search's pre-installed Google App overlay).

### Why Pure Web + PWA (No Tauri / Electron `.exe`)
While a native WebView wrapper (such as Rust/Tauri WebView2 or C++ WebView2) could hide `decorations: false` and strip the browser's anti-phishing link bar completely (which pure browser code or even Rust/C++ compiled to WebAssembly cannot do inside Chrome/Edge), the goal of **Floating Notes** is **zero-install universal web access** from any browser link (`https://floating-notes.vercel.app/`):
1. **Desktop Cross-App Floating, Pin/Unpin & Multi-Window (`Document Picture-in-Picture` + `/floating`):** Default **Float** opens a genuine OS-level always-on-top Document PiP window above all desktop applications (`disallowReturnToOpener: true`, zero redundant mid-header bar—just the browser's single origin strip + clean note canvas with inline title & hover-only pills for `Pin`, `T`, `Copy`). Clicking **Unpin** transitions seamlessly into an unpinned `/floating` popup preserving position/size so the window behaves like a regular OS window; clicking **Pin** in a popup requests 1-click re-pinning back to PiP. Users can also open **2+ floating note windows** simultaneously from `FloatingDock` or any sidebar note card (`ExternalLink`), kept live-synced at 0ms over `BroadcastChannel` + `localStorage`.
2. **Mobile Floating & Installable PWA (`FloatingMiniPad.tsx` + Pop-up View):** Mobile viewports toggle an interactive draggable and corner-resizable in-app card (`FloatingMiniPad`), and a native `beforeinstallprompt` **Install PWA** control in `Sidebar.tsx` lets Android/iOS users install the standalone app (`manifest.json`) for OS Split Screen or Pop-up View above any app.
3. **Installable PWA (`window-controls-overlay`):** `public/manifest.json` declares `"display_override": ["window-controls-overlay", "standalone"]` and `public/icon.svg`, enabling desktop Chrome/Edge app-mode installation without an address bar and Android split-screen/pop-up view support.
4. **Seamless Guest Temporary Notes + 3 Access Options (`WorkspaceModal.tsx`):**
   - **Guest / Temporary Default:** Just click **New Note** and write immediately; notes persist across reloads and tabs via `localStorage` + silent IP-scoped background sync (`/api/temp/notes`, 6-minute TTL retention).
   - **Keyword (No Password):** Type any keyword and press Enter for shared-by-keyword everyday notes (`keywordHash`), paired with strength scoring and privacy advisories.
   - **Email + Password & Google OAuth:** Private authenticated MongoDB workspaces.
5. **Word-Style Rich Editor, Resizable Images & Math (`editorExtensions.ts`):**
   - Heading selector (`Normal / H1–H6`), editable **Font Size** (`px` combobox + presets), **drag-to-resize / preset width / `×` delete** controls on every image (`imageExtension.tsx`), clipboard screenshot pasting (`Ctrl+V`) & compression (`imageHelper.ts`), smart `.md` conversion & raw `MD` toggle (`markdownHelper.ts`), and KaTeX LaTeX math (`$...$` & `$$...$$`, `mathExtension.tsx`).

## 2. Technology Stack

| Layer | Technology | Notes |
|---|---|---|
| **Framework & Language** | Next.js `16.2.9` (App Router), React `19.2.4`, TypeScript `^5` | Pure web + PWA architecture (no Electron/Tauri `.exe` layer) |
| **Styling & Icons** | Tailwind CSS v4 (`@tailwindcss/postcss`), custom CSS tokens (`src/app/globals.css`), `next-themes` `^0.4.6`, `lucide-react` `^1.21.0` | Balanced Black & White Monochrome Light & Dark themes with `.ProseMirror` typography |
| **Rich Text, Images & Math** | TipTap `^3.27.1` (`StarterKit`, `Placeholder`, `Underline`, `TextStyle`, `FontSize`, `ResizableImage`), `InlineMath`/`BlockMath`, `katex` `^0.16.21` | Word-style formatting, resizable/deletable images, H1–H6 headings & KaTeX math |
| **Floating & PWA Engine** | `Document Picture-in-Picture API`, `BroadcastChannel`, PWA `beforeinstallprompt` / `window-controls-overlay` | Desktop cross-app PiP (`FloatingPiPContent.tsx`), `/floating` popups, `FloatingMiniPad.tsx` |
| **Client State & Sync** | Zustand `^5.0.14` (`persist` with `partialize`), 0ms in-memory + 800ms debounced cloud sync | Key `floating-notes-storage` persisted locally; background IP temp sync when unauthenticated |
| **Authentication** | NextAuth.js `^4.24.14`, `@auth/mongodb-adapter` `^3.11.2`, `bcryptjs` `^3.0.3` | JWT sessions (`CredentialsProvider` + `GoogleProvider`) + HttpOnly Keyword cookie |
| **Database** | MongoDB (`mongodb` `^6.10.0`, `mongoose` `^9.7.2`) + `temp-server.ts` memory fallback | Unified `Note` schema supporting `'user'`, `'keyword'`, and `'temp'` (TTL index) |
| **Testing & QA** | Node `node --test` (`src/lib/core.test.ts`), ESLint 9, TypeScript `tsc`, Turbopack `next build` | Unit tests for keyword, markdown/math/exporter, temp IP store, mapper, and Zustand store |

## 3. System Architecture

```text
+-------------------------------------------------------------------------+
|                            Browser Client                               |
|                                                                         |
|  Main Workspace (/)                           Floating Views            |
|  - WorkspaceCoordinator                       - Document PiP (1-layer)  |
|  - Sidebar (Drawer/Search/Import .md)         - /floating Popup Route   |
|  - Editor (Rich / MD / Image / LaTeX)         - FloatingMiniPad (Touch) |
|  - Installable PWA Pop-up View (Mobile)                                 |
|           |                                             |               |
|           +---> Zustand useNoteStore (0ms live sync) <--+               |
|           |     localStorage ("floating-notes-storage")                 |
|           |     + BroadcastChannel ("floatnote-sync")                   |
+-----------|-------------------------------------------------------------+
            |
            +---> src/lib/exporter.ts -----> Download (.md / .txt / .html)
            |
            +---> Guest / Default Mode (Not signed in)
            |       Background IP sync -> /api/temp/notes (6-min TTL)
            |
            +---> Workspace Mode = 'keyword'
            |       POST|DELETE /api/keyword/session  (HttpOnly cookie)
            |       GET|POST|PUT|DELETE /api/keyword/notes (keywordHash)
            |
            +---> Workspace Mode = 'account'
                    POST /api/register (bcryptjs)
                    /api/auth/[...nextauth] (Credentials + Google + MongoDBAdapter)
                    GET|POST|PUT|DELETE /api/notes (session.user.id)
                                  |
                                  v
                        [ MongoDB Database ]
                  (plus in-memory fallback for Temp mode if MONGODB_URI unset)
```

## 4. Database & Storage Overview

| Store / Collection | Source | Key Fields & Responsibility |
|---|---|---|
| `localStorage['floating-notes-storage']` | `src/store/useNoteStore.ts` | Persisted partial state: `notes[]` (`id`, `title`, `content`, `tags`, `color`, `group`, `sortOrder`, `updatedAt`), `groups[]`, `groupColors{}`, `collapsedGroups[]`, `activeNoteId`, `searchQuery`, `workspaceMode`, `activeKeyword`. |
| Cookie `floatnote_keyword` | `src/app/api/keyword/session/route.ts` | HttpOnly `SameSite=Lax` cookie storing normalized active keyword (30-day TTL). |
| MongoDB `users` | `src/models/User.ts`, `src/app/api/register/route.ts` | Stores `name`, `email` (unique lowercase), `password` (`bcryptjs` hash), `image`, `emailVerified`, timestamps. |
| MongoDB `notes` | `src/models/Note.ts`, `/api/notes`, `/api/keyword/notes`, `/api/temp/notes` | Stores `title`, `content`, `ownerType` (`'user' \| 'keyword' \| 'temp'`), `userId`, `keywordHash`, `ipHash`, `expiresAt` (TTL index), `tags[]`, `color`, `group`, `sortOrder`, timestamps. |
| In-Memory `globalThis.__floatnoteTempStore` | `src/lib/temp-server.ts` | Fallback store for background IP guest notes when `MONGODB_URI` is unset locally. |

## 5. Repository Folder Tree

```text
Floating-Notes/
├── .env.example
├── .gitignore
├── AGENTS.md
├── README.md
├── eslint.config.mjs
├── next.config.ts
├── package.json
├── package-lock.json
├── postcss.config.mjs
├── tsconfig.json
├── docs/
│   ├── about_project.md
│   ├── backlog.md
│   ├── ChangeLog.md
│   └── codebase_map.md
├── public/
│   ├── apple-touch-icon.png
│   ├── icon-192.png
│   ├── icon-512.png
│   ├── icon-maskable-512.png
│   ├── icon.svg
│   ├── llms.txt
│   ├── manifest.json
│   ├── preview.png
│   ├── sw.js
│   └── *.svg
└── src/
    ├── app/
    │   ├── api/
    │   │   ├── auth/[...nextauth]/route.ts
    │   │   ├── keyword/
    │   │   │   ├── notes/route.ts
    │   │   │   └── session/route.ts
    │   │   ├── notes/route.ts
    │   │   ├── register/route.ts
    │   │   └── temp/notes/route.ts
    │   ├── floating/
    │   │   ├── layout.tsx
    │   │   └── page.tsx
    │   ├── guide/page.tsx
    │   ├── favicon.ico
    │   ├── globals.css
    │   ├── layout.tsx
    │   ├── page.tsx
    │   ├── robots.ts
    │   └── sitemap.ts
    ├── components/
    │   ├── AuthProvider.tsx
    │   ├── Editor.tsx
    │   ├── FloatingDock.tsx
    │   ├── FloatingMiniPad.tsx
    │   ├── FloatingPiPContent.tsx
    │   ├── FloatingToolbar.tsx
    │   ├── FontHeadingControls.tsx
    │   ├── MobileFloatModal.tsx
    │   ├── Sidebar.tsx
    │   ├── ThemeProvider.tsx
    │   ├── WorkspaceCoordinator.tsx
    │   └── WorkspaceModal.tsx
    ├── lib/
    │   ├── auth.ts
    │   ├── core.test.ts
    │   ├── db/
    │   │   ├── mongodb.ts
    │   │   └── mongodbClient.ts
    │   ├── editorExtensions.ts
    │   ├── exporter.ts
    │   ├── floating.ts
    │   ├── imageExtension.tsx
    │   ├── imageHelper.ts
    │   ├── keyword.ts
    │   ├── keyword-server.ts
    │   ├── markdownHelper.ts
    │   ├── mathExtension.tsx
    │   ├── migrate.ts
    │   ├── note-mapper.ts
    │   ├── noteColors.ts
    │   ├── pwa.ts
    │   ├── site.ts
    │   ├── temp-server.ts
    │   └── workspaceActions.ts
    ├── models/
    │   ├── Note.ts
    │   └── User.ts
    ├── store/
    │   └── useNoteStore.ts
    └── types/
        └── next-auth.d.ts
```

## 6. Related Documentation

- [`docs/codebase_map.md`](./codebase_map.md) - Full technical reference: module dependencies, backend/frontend contracts, data flows, and extension guide
- [`docs/backlog.md`](./backlog.md) - SRS requirements checklist, module backlog, and Sprint 1 to 11 tracker
- [`docs/ChangeLog.md`](./ChangeLog.md) - Chronological changelog
- [`README.md`](../README.md) - Project introduction and environment setup
