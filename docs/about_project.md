# Floating Notes (`FloatNote`) - Project Overview, Tech Stack & Architecture

**Live URL:** [https://floating-notes.vercel.app/](https://floating-notes.vercel.app/)

Floating Notes (`FloatNote`) is a responsive, local-first web note-taking application built with Next.js 16, TipTap, KaTeX, Zustand, NextAuth v4, and MongoDB. Inspired by floating live-score widgets (such as FIFA World Cup score cards), it lets users keep any note floating **Always on Top**, resize it, cycle between notes, switch between rich formatting or raw Markdown, paste images, write LaTeX math, and share notes across devices via **6-minute IP Temporary Spaces**, zero-password **Keyword** spaces, or private **Email / Google** authentication.

## 1. Problem Statement & Solution

### The Problem
- **Browser Tab Friction:** Traditional web note tools live inside browser tabs, making it awkward to keep a reference or scratchpad visible side-by-side while working in other applications.
- **Mandatory Account / Keyword Friction:** Many tools require full login—or even typing a keyword—just to jot a short-lived cross-device note that should vanish automatically after a few minutes.
- **Plain Scratchpad Limitations:** Casual note pads often lack screenshot pasting, Markdown paste/source editing, and LaTeX math equations.

### The Solution
1. **Redesigned Always-On-Top Floating Widget:**
   - **Document Picture-in-Picture (`Float On Top`):** Chromium desktop browsers launch a real OS-level always-on-top window via React `createPortal` (`FloatingPiPContent.tsx`) with `<base>` stylesheet/font cloning so KaTeX and theme styles render cleanly.
   - **Desktop Popup (`/floating`) & Mobile Mini-Pad (`FloatingMiniPad.tsx`):** Automatic fallbacks for non-PiP desktop browsers (`BroadcastChannel` + `localStorage`) and mobile viewports (draggable, collapsible, corner-resizable overlay).
   - **FIFA-Card Ergonomics:** 2px note color accent bar, note cycling (`<` / `>`), inline title editing, collapsible minimal toolbar toggle (`SlidersHorizontal`), quick Copy Markdown button, live word count, and temp countdown timer.
2. **Four Flexible Workspace & Privacy Modes (`WorkspaceModal.tsx`):**
   - **Temporary IP Space (6 min, Zero Keyword, Zero Login):** Notes are scoped to the caller's IP address (`ipHash` via SHA-256) with a 6-minute TTL (`expiresAt`), a live countdown badge (`TempCountdown.tsx`), and MongoDB TTL index + in-memory fallback when `MONGODB_URI` is unset. Ideal for quick ephemeral cross-device notes on the same network; auto-deletes after 6 minutes.
   - **Keyword Space (No Password):** Enter any keyword and press Enter to open/create a persistent shared-by-keyword cloud workspace (`keywordHash`), with live strength hints and privacy advisories recommending everyday non-sensitive notes only.
   - **Email + Password & Google OAuth (Private):** Protected account workspaces via NextAuth (`bcryptjs` Credentials + `GoogleProvider`).
   - **Local-First Offline Scratchpad:** Instant `localStorage` editing with optional merge into Temp, Keyword, or Account workspaces.
3. **Advanced Editor Capabilities (`editorExtensions.ts`, `mathExtension.tsx`, `markdownHelper.ts`, `imageHelper.ts`):**
   - **Image Paste & Upload:** Paste screenshots (`Ctrl+V`), drag & drop images, or click `ImagePlus` to auto-compress large images (`canvas` WebP/JPEG) and embed them inline.
   - **Markdown (`.md`) Support:** Live TipTap input rules, smart Markdown paste conversion (`looksLikeMarkdown`), `.md`/`.txt` file import & drop, raw `MD` source toggle (`htmlToMarkdown` <-> `markdownToHtml`), Copy as Markdown, and `.md` export.
   - **LaTeX Math Support:** Type `$E=mc^2$` (inline) or `$$...$$` (block), or click the `Σ` button, rendered via KaTeX with click-to-edit LaTeX popovers.

## 2. Technology Stack

| Layer | Technology | Notes |
|---|---|---|
| **Framework & Language** | Next.js `16.2.9` (App Router), React `19.2.4`, TypeScript `^5` | Server shell (`page.tsx`) + Client Components |
| **Styling & Icons** | Tailwind CSS v4 (`@tailwindcss/postcss`), custom CSS tokens (`src/app/globals.css`), `next-themes` `^0.4.6`, `lucide-react` `^1.21.0` | Balanced Light & Dark themes with `.ProseMirror` rich typography |
| **Rich Text, Images & Math** | TipTap `^3.27.1` (`StarterKit`, `Placeholder`, `Underline`, `@tiptap/extension-image`), custom `InlineMath`/`BlockMath` nodes, `katex` `^0.16.21` | Shared `createNoteExtensions()` across main canvas and all floating surfaces |
| **Client State & Sync** | Zustand `^5.0.14` (`persist` with `partialize`), `BroadcastChannel`, debounced cloud CRUD | Key `floating-notes-storage` persisted locally; auto-syncs `/api/notes`, `/api/keyword/notes`, or `/api/temp/notes` |
| **Authentication** | NextAuth.js `^4.24.14`, `@auth/mongodb-adapter` `^3.11.2`, `bcryptjs` `^3.0.3` | JWT sessions (`CredentialsProvider` + `GoogleProvider`) + HttpOnly Keyword cookie + IP-hashed Temp space |
| **Database** | MongoDB (`mongodb` `^6.10.0`, `mongoose` `^9.7.2`) + `temp-server.ts` in-memory fallback | Unified Mongoose `Note` model with TTL index (`expiresAt`) for 6-min temporary notes |
| **Testing & QA** | Node `node --test` (`src/lib/core.test.ts`), ESLint 9, TypeScript `tsc`, Turbopack `next build` | Unit tests for keyword, markdown/math/exporter, temp IP store, mapper, and Zustand store |

## 3. System Architecture

```text
+-------------------------------------------------------------------------+
|                            Browser Client                               |
|                                                                         |
|  Main Workspace (/)                           Floating Views            |
|  - WorkspaceCoordinator                       - Document PiP Portal     |
|  - Sidebar (Drawer/Search/Import .md)         - /floating Popup Route   |
|  - Editor (Rich / MD / Image / LaTeX)         - FloatingMiniPad (Mobile)|
|           |                                             |               |
|           +---> Zustand useNoteStore <------------------+               |
|           |     localStorage ("floating-notes-storage")                 |
|           |     + BroadcastChannel ("floatnote-sync")                   |
+-----------|-------------------------------------------------------------+
            |
            +---> src/lib/exporter.ts -----> Download (.md / .txt / .html)
            |
            +---> Workspace Mode = 'temp'
            |       GET|POST|PUT|DELETE /api/temp/notes (ipHash, 6-min TTL)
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
| `localStorage['floating-notes-storage']` | `src/store/useNoteStore.ts` | Persisted partial state: `notes[]` (`id`, `title`, `content`, `tags`, `color`, `isPinned`, `updatedAt`, `expiresAt`), `activeNoteId`, `searchQuery`, `workspaceMode`, `activeKeyword`. |
| Cookie `floatnote_keyword` | `src/app/api/keyword/session/route.ts` | HttpOnly `SameSite=Lax` cookie storing normalized active keyword (30-day TTL). |
| MongoDB `users` | `src/models/User.ts`, `src/app/api/register/route.ts` | Stores `name`, `email` (unique lowercase), `password` (`bcryptjs` hash), `image`, `emailVerified`, timestamps. |
| MongoDB `notes` | `src/models/Note.ts`, `/api/notes`, `/api/keyword/notes`, `/api/temp/notes` | Stores `title`, `content`, `ownerType` (`'user' \| 'keyword' \| 'temp'`), `userId`, `keywordHash`, `ipHash`, `expiresAt` (TTL index), `tags[]`, `color`, `isPinned`, timestamps. |
| In-Memory `globalThis.__floatnoteTempStore` | `src/lib/temp-server.ts` | Fallback store for 6-minute IP temporary notes when `MONGODB_URI` is not configured locally. |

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
    │   ├── TempCountdown.tsx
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
