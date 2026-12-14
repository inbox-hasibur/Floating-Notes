# Floating Notes (`FloatNote`) - Project Overview, Tech Stack & Architecture

**Live URL:** [https://floating-notes.vercel.app/](https://floating-notes.vercel.app/)

Floating Notes (`FloatNote`) is a responsive, local-first web note-taking application built with Next.js 16, TipTap, Zustand, NextAuth v4, and MongoDB. Inspired by floating live-score widgets (such as FIFA World Cup score cards), it lets users keep any note floating **Always on Top**, resize it, place it anywhere alongside other desktop or mobile apps, and access everyday notes across devices with zero-password **Keyword** spaces or private **Email / Google** authentication.

## 1. Problem Statement & Solution

### The Problem
- **Browser Tab Friction:** Traditional web note tools like Google Keep live inside browser tabs, making it awkward to keep a reference or scratchpad visible side-by-side while working in other applications.
- **Mandatory Account Friction:** Many cloud note tools require full Google login even for casual daily scratchpads or quick cross-device memos.
- **Mobile vs. Desktop Gap:** Desktop popup workflows often break on mobile touch viewports.

### The Solution
1. **True Always-On-Top Floating Engine:**
   - **Document Picture-in-Picture (`window.documentPictureInPicture`):** On Chromium desktop browsers, **Float On Top** launches a real OS-level always-on-top window rendered via React `createPortal` (`src/components/FloatingPiPContent.tsx`) with live TipTap editing, title updates, and resize/drag positioning above all apps.
   - **Browser Popup Fallback (`/floating`):** On desktop browsers without Document PiP, launches a clean standalone popup window synced instantaneously via `BroadcastChannel` + `localStorage`.
   - **Mobile Floating Mini-Pad (`FloatingMiniPad.tsx`):** On narrow/touch screens (`< 768px`), opens a draggable, collapsible, corner-resizable floating overlay directly in the viewport.
2. **Three Flexible Access & Privacy Modes (`WorkspaceModal.tsx`):**
   - **Keyword Space (No Password):** Enter any keyword (with live strength indicator and random keyword suggestion) and press Enter to open or create a shared-by-keyword cloud workspace in MongoDB (`ownerType: 'keyword'`, indexed by deterministic SHA-256 `keywordHash`). Includes clear UI warnings recommending Keyword mode for **everyday non-sensitive notes** only, since anyone entering the same keyword can read/edit that space.
   - **Email + Password (Private):** Register and sign in securely via `bcryptjs` + NextAuth `CredentialsProvider` for private notes.
   - **Google OAuth (Private):** One-click Google sign-in via NextAuth `GoogleProvider` (shown automatically when `GOOGLE_ID` and `GOOGLE_SECRET` are configured).
   - **Local-First Offline Scratchpad:** Write immediately without logging in, with an optional checkbox to merge local notes when entering a Keyword or Account workspace.
3. **Calm Redesigned UI & Mobile Responsiveness:**
   - Responsive slide-over mobile sidebar drawer + desktop rail, instant live search (`title`, plain-text snippet, `tags`), note pinning, 6 color accents, horizontally scrollable formatting toolbar, full Light/Dark CSS variable parity, and fixed `.md` / `.txt` / `.html` export.

## 2. Technology Stack

| Layer | Technology | Notes |
|---|---|---|
| **Framework & Language** | Next.js `16.2.9` (App Router), React `19.2.4`, TypeScript `^5` | Server shell (`page.tsx`) + Client Components (`Sidebar`, `Editor`, `WorkspaceModal`, `FloatingDock`) |
| **Styling & Icons** | Tailwind CSS v4 (`@tailwindcss/postcss`), custom CSS tokens (`src/app/globals.css`), `next-themes` `^0.4.6`, `lucide-react` `^1.21.0` | Balanced Light & Dark themes with `.ProseMirror` rich typography |
| **Rich Text Editor** | TipTap `^3.27.1` (`@tiptap/react`, `StarterKit`, `Placeholder`, `Underline`) | Shared formatting across main canvas, Document PiP portal, `/floating` popup, and mobile mini-pad |
| **Client State & Sync** | Zustand `^5.0.14` (`persist` with `partialize`), `BroadcastChannel`, debounced cloud CRUD | Key `floating-notes-storage` persisted locally; automatic sync to `/api/notes` or `/api/keyword/notes` |
| **Authentication** | NextAuth.js `^4.24.14`, `@auth/mongodb-adapter` `^3.11.2`, `bcryptjs` `^3.0.3` | JWT sessions (`CredentialsProvider` + `GoogleProvider`) + HttpOnly cookie/header Keyword spaces |
| **Database** | MongoDB (`mongodb` `^6.10.0`, `mongoose` `^9.7.2`) | Unified Mongoose `Note` collection supporting `user` and `keyword` spaces |
| **Testing & QA** | Node built-in `node --test` (`src/lib/core.test.ts`), ESLint 9, TypeScript `tsc`, Turbopack `next build` | Pure logic, exporter, mapper, and Zustand store unit coverage |

## 3. System Architecture

```text
+-------------------------------------------------------------------------+
|                            Browser Client                               |
|                                                                         |
|  Main Workspace (/)                           Floating Views            |
|  - WorkspaceCoordinator                       - Document PiP Portal     |
|  - Sidebar (Drawer/Search/Pin)                - /floating Popup Route   |
|  - Editor + WorkspaceModal                    - FloatingMiniPad (Mobile)|
|           |                                             |               |
|           +---> Zustand useNoteStore <------------------+               |
|           |     localStorage ("floating-notes-storage")                 |
|           |     + BroadcastChannel ("floatnote-sync")                   |
+-----------|-------------------------------------------------------------+
            |
            +---> src/lib/exporter.ts -----> Download (.md / .txt / .html)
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
                  collections: users, notes, adapter collections
```

## 4. Database & Storage Overview

| Store / Collection | Source | Key Fields & Responsibility |
|---|---|---|
| `localStorage['floating-notes-storage']` | `src/store/useNoteStore.ts` | Persisted partial state: `notes[]` (`id`, `title`, `content`, `tags`, `color`, `isPinned`, `updatedAt`), `activeNoteId`, `searchQuery`, `workspaceMode`, `activeKeyword`. |
| Cookie `floatnote_keyword` | `src/app/api/keyword/session/route.ts` | HttpOnly `SameSite=Lax` cookie storing normalized active keyword (30-day TTL). |
| MongoDB `users` | `src/models/User.ts`, `src/app/api/register/route.ts` | Stores `name`, `email` (unique lowercase), `password` (`bcryptjs` hash), `image`, `emailVerified`, timestamps. |
| MongoDB `notes` | `src/models/Note.ts`, `/api/notes`, `/api/keyword/notes` | Stores `title`, `content`, `ownerType` (`'user'` or `'keyword'`), `userId` (ObjectId ref `User`), `keywordHash` (SHA-256), `tags[]`, `color`, `isPinned`, timestamps. |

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
    │   │   └── register/route.ts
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
    │   ├── exporter.ts
    │   ├── floating.ts
    │   ├── keyword.ts
    │   ├── keyword-server.ts
    │   ├── migrate.ts
    │   ├── note-mapper.ts
    │   ├── noteColors.ts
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
- [`docs/backlog.md`](./backlog.md) - SRS requirements checklist, module backlog, and Sprint 1 to 9 tracker
- [`docs/ChangeLog.md`](./ChangeLog.md) - Chronological changelog
- [`README.md`](../README.md) - Project introduction and environment setup
