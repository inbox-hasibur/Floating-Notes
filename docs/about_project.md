# Floating Notes (`FloatNote`) - Project Overview, Tech Stack & Architecture

**Live URL:** [https://floating-notes.vercel.app/](https://floating-notes.vercel.app/)

Floating Notes (`FloatNote`) is a responsive, local-first web note-taking application built with Next.js 16, TipTap, KaTeX, Zustand, NextAuth v4, and MongoDB. Inspired by floating live-score widgets (such as FIFA World Cup score cards), it lets users keep any note floating **Always on Top** or as a **100% bezelless in-app floating card**, paste images, edit raw Markdown, render LaTeX math, write seamless temporary guest notes that survive reloads/tabs, or sync across devices with **Keyword**, **Email**, or **Google** access.

## 1. Problem Statement & Solution

### The Problem
- **Browser Tab Friction:** Traditional web note tools live inside browser tabs, making it awkward to keep a reference visible side-by-side while working in other apps.
- **Accidental Data Loss on Quick Notes:** Without an account, refreshing or switching tabs on temporary browser scratchpads risks losing quick notes.
- **Mandatory Account Friction:** Requiring full login for everyday memos slows down capture.

### The Solution
1. **Seamless Default Temporary Notes (Reload & Tab Resilient):**
   - Users simply click **New Note** and start typing with zero login. Notes save immediately in `localStorage` AND quietly synchronize in the background to `/api/temp/notes` (IP-hashed, 6-minute server TTL retention with MongoDB TTL index + in-memory fallback) so reloads, new tabs, or reopened sessions on the same network retain recent temporary notes seamlessly without intrusive countdown UI.
2. **Three Clean Access Options (`WorkspaceModal.tsx`):**
   - **Keyword (No Password):** Enter any keyword and press Enter for persistent cross-device everyday notes (`keywordHash`), with live strength indicator and privacy advisories.
   - **Email + Password (Private):** Protected account registration and login (`bcryptjs` Credentials).
   - **Google Auth (Private):** One-click Google OAuth (`GoogleProvider`).
3. **Unified Floating Experience (`FloatingDock.tsx`):**
   - **Single `Float` Button (`Layers` icon):** On desktop Chromium, launches a `Document Picture-in-Picture` window (`disallowReturnToOpener: true`, `350x270`) styled cleanly after the Layer Card design (`FloatingPiPContent.tsx`: `34px` header with grip icon, color dot, editable title, note cycling `<` / `>`, `Aa` collapsible toolbar, Copy `.md`, `X` dock, and exact stylesheet/font cloning via `copyStylesToWindow()`) so it floats over all apps with live 0ms bidirectional keystroke sync.
   - **Cross-Browser & Mobile Fallbacks:** Falls back automatically to `/floating` popup on non-PiP desktop browsers and `FloatingMiniPad.tsx` (draggable, corner-resizable, collapsible) on mobile/popup-blocked viewports.
4. **Advanced Rich Editor (`editorExtensions.ts`):**
   - Inline image paste (`Ctrl+V`) / drag-drop / upload with client canvas compression (`imageHelper.ts`), smart `.md` paste conversion & raw `MD` editor toggle (`markdownHelper.ts`), and KaTeX LaTeX math (`$...$` & `$$...$$`, `mathExtension.tsx`).

## 2. Technology Stack

| Layer | Technology | Notes |
|---|---|---|
| **Framework & Language** | Next.js `16.2.9` (App Router), React `19.2.4`, TypeScript `^5` | Server shell (`page.tsx`) + Client Components |
| **Styling & Icons** | Tailwind CSS v4 (`@tailwindcss/postcss`), custom CSS tokens (`src/app/globals.css`), `next-themes` `^0.4.6`, `lucide-react` `^1.21.0` | Balanced Light & Dark themes with `.ProseMirror` rich typography |
| **Rich Text, Images & Math** | TipTap `^3.27.1` (`StarterKit`, `Placeholder`, `Underline`, `@tiptap/extension-image`), custom `InlineMath`/`BlockMath` nodes, `katex` `^0.16.21` | Shared `createNoteExtensions()` across main editor and all floating surfaces |
| **Client State & Sync** | Zustand `^5.0.14` (`persist` with `partialize`), `BroadcastChannel`, 0ms store + 800ms debounced cloud sync | Key `floating-notes-storage` persisted locally; background IP temp sync when unauthenticated |
| **Authentication** | NextAuth.js `^4.24.14`, `@auth/mongodb-adapter` `^3.11.2`, `bcryptjs` `^3.0.3` | JWT sessions (`CredentialsProvider` + `GoogleProvider`) + HttpOnly Keyword cookie |
| **Database** | MongoDB (`mongodb` `^6.10.0`, `mongoose` `^9.7.2`) + `temp-server.ts` memory fallback | Unified `Note` schema supporting `'user'`, `'keyword'`, and `'temp'` (TTL index) |
| **Testing & QA** | Node `node --test` (`src/lib/core.test.ts`), ESLint 9, TypeScript `tsc`, Turbopack `next build` | Unit tests for keyword, markdown/math/exporter, temp IP store, mapper, and Zustand store |

## 3. System Architecture

```text
+-------------------------------------------------------------------------+
|                            Browser Client                               |
|                                                                         |
|  Main Workspace (/)                           Floating Views            |
|  - WorkspaceCoordinator                       - Document PiP Portal     |
|  - Sidebar (Drawer/Search/Import .md)         - Bezelless Card (MiniPad)|
|  - Editor (Rich / MD / Image / LaTeX)         - /floating Popup Route   |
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
| `localStorage['floating-notes-storage']` | `src/store/useNoteStore.ts` | Persisted partial state: `notes[]` (`id`, `title`, `content`, `tags`, `color`, `isPinned`, `updatedAt`), `activeNoteId`, `searchQuery`, `workspaceMode`, `activeKeyword`. |
| Cookie `floatnote_keyword` | `src/app/api/keyword/session/route.ts` | HttpOnly `SameSite=Lax` cookie storing normalized active keyword (30-day TTL). |
| MongoDB `users` | `src/models/User.ts`, `src/app/api/register/route.ts` | Stores `name`, `email` (unique lowercase), `password` (`bcryptjs` hash), `image`, `emailVerified`, timestamps. |
| MongoDB `notes` | `src/models/Note.ts`, `/api/notes`, `/api/keyword/notes`, `/api/temp/notes` | Stores `title`, `content`, `ownerType` (`'user' \| 'keyword' \| 'temp'`), `userId`, `keywordHash`, `ipHash`, `expiresAt` (TTL index), `tags[]`, `color`, `isPinned`, timestamps. |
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
│   ├── manifest.json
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
    │   ├── floating/page.tsx
    │   ├── favicon.ico
    │   ├── globals.css
    │   ├── layout.tsx
    │   ├── page.tsx
    │   └── sitemap.ts
    ├── components/
    │   ├── AuthProvider.tsx
    │   ├── Editor.tsx
    │   ├── FloatingDock.tsx
    │   ├── FloatingMiniPad.tsx
    │   ├── FloatingPiPContent.tsx
    │   ├── FloatingToolbar.tsx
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
    │   ├── imageHelper.ts
    │   ├── keyword.ts
    │   ├── keyword-server.ts
    │   ├── markdownHelper.ts
    │   ├── mathExtension.tsx
    │   ├── migrate.ts
    │   ├── note-mapper.ts
    │   ├── noteColors.ts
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
- [`docs/backlog.md`](./backlog.md) - SRS requirements checklist, module backlog, and Sprint 1 to 10 tracker
- [`docs/ChangeLog.md`](./ChangeLog.md) - Chronological changelog
- [`README.md`](../README.md) - Project introduction and environment setup
