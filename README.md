<div align="center">
  <img src="public/icon.svg" alt="FloatingNote Logo" width="84" height="84" />
  <h1>FloatingNote</h1>
  <p><sub>Developed by <a href="https://incodebd.com"><strong>IncodeBD</strong></a></sub></p>

  <p>
    <a href="https://floatingnote.vercel.app"><img src="https://img.shields.io/badge/Live_App-floatingnote.vercel.app-18181B?style=flat-square&logo=vercel" alt="Live App" /></a>
    <a href="https://nextjs.org"><img src="https://img.shields.io/badge/Next.js-16%20Turbopack-000000?style=flat-square&logo=next.js" alt="Next.js" /></a>
    <a href="https://react.dev"><img src="https://img.shields.io/badge/React-19-20232A?style=flat-square&logo=react" alt="React 19" /></a>
    <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-5.0-3178C6?style=flat-square&logo=typescript" alt="TypeScript" /></a>
    <a href="https://tailwindcss.com"><img src="https://img.shields.io/badge/Tailwind_CSS-4.0-38B2AC?style=flat-square&logo=tailwind-css" alt="Tailwind CSS" /></a>
    <a href="https://tiptap.dev"><img src="https://img.shields.io/badge/TipTap-Rich%20%2B%20LaTeX-111827?style=flat-square" alt="TipTap & KaTeX" /></a>
    <a href="https://www.mongodb.com"><img src="https://img.shields.io/badge/MongoDB-Mongoose_9-47A248?style=flat-square&logo=mongodb&logoColor=white" alt="MongoDB" /></a>
    <img src="https://img.shields.io/badge/PWA-Installable-5A0FC8?style=flat-square&logo=pwa&logoColor=white" alt="PWA Installable" />
  </p>

  <h3>Free Online Sticky Notes &amp; Always-On-Top Floating Notes — Directly From Your Browser.</h3>

  <p>
    Pin notes above your workspace, open 2+ floating windows with 0ms live sync, organize with groups &amp; drag-and-drop sorting, paste screenshots, or write Markdown and LaTeX math.<br />
    Start writing immediately with zero login, or sync anywhere using a Keyword, Email, or Google.
  </p>

  <p>
    <a href="https://floatingnote.vercel.app">
      <img src="https://img.shields.io/badge/Launch%20FloatingNote-floatingnote.vercel.app-18181B?style=for-the-badge&logo=vercel&logoColor=white" alt="Launch FloatingNote Web App" />
    </a>
  </p>

  <br />

  <a href="https://floatingnote.vercel.app">
    <img src="public/preview.png" alt="FloatingNote Web App Interface Preview" width="900" style="border-radius: 12px; box-shadow: 0 12px 40px rgba(0,0,0,0.35);" />
  </a>
</div>

---

## Why FloatingNote? (Problem & Solution)

- **The Problem:** Traditional web note apps (like Google Keep) stay trapped inside browser tabs instead of staying visible side-by-side over code editors, lectures, videos, or meetings—and force account login just to jot down a quick temporary memo, risking lost scratch text across reloads.
- **The Solution:** Inspired by Windows Sticky Notes and pinned live sports score capsules, **FloatingNote** works seamlessly across desktop and mobile. On desktop, click **Float** to pop a single-layer Always-on-Top note out over any app via **Document Picture-in-Picture**; on mobile Android, install our companion `.apk` for 1-tap `SYSTEM_ALERT_WINDOW` overlays or use the PWA Pop-up View. Write immediately without logging in, or sync via **Keyword**, **Email**, or **Google**.

---

## Key Features

- **Single-Layer Always-on-Top Floating:** Clean inline canvas directly underneath Chromium's thin origin bar—no redundant middle header layers, with quiet hover controls (`< >`, `Pin/Unpin`, `T` toolbar toggle, and `Copy .md`).
- **Pin / Unpin & Multi-Window (2+):** Keep a note pinned **Always-on-Top**, click **Unpin** to convert it seamlessly into a normal `/floating` popup preserving position and size, or launch multiple floating note windows side-by-side with `0ms` live sync.
- **Mobile Interactive Pad & PWA Pop-up Mode:** Draggable and corner-resizable in-app touch pad (`FloatingMiniPad`), plus 1-tap **Install App (PWA)** prompt for editable multi-app floating via Android Pop-up View / Split Screen.
- **Groups & Drag-and-Drop Sorting:** Create Edge-style named color groups, reorder notes inside any group or ungrouped list by dragging, or move via right-click / card menus.
- **Word-Style Toolbar, Resizable Images, Markdown & LaTeX:** Switch between `Normal` and `H1–H6` headings, type or pick custom **Font Sizes**, paste screenshots (`Ctrl+V`) with corner **drag-resize**, `25%`/`50%`/`100%` presets & 1-click **`×` delete**, auto-convert `.md` + raw `MD` mode, write `$LaTeX$` (`KaTeX`), and export `.md` / `.txt` / `.html`.
- **Zero-Friction Guest Notes + 3 Access Options:** Guest notes survive tab reloads via `localStorage` + silent IP-scoped backup (`/api/temp/notes`), or switch anytime to passwordless **Keyword**, **Email + Password**, or **Google OAuth**.

---

## Floating Surfaces & Access Modes

| Mode / Surface | Platform | Behavior & Best For |
| :--- | :--- | :--- |
| **Document PiP (Default Float)** | Desktop Chrome / Edge | OS-level Always-on-Top interactive editor over any app |
| **Normal Popup (`/floating`)** | Desktop (Unpinned / Firefox) | Regular unpinned OS windows; open 2+ notes side-by-side |
| **Interactive Mini-Pad** | Mobile / Popup Blocked | Touch-draggable & corner-resizable editor card inside viewport |
| **Installed PWA App** | Chrome / Edge / Android | Standalone window (`window-controls-overlay`); editable OS Pop-up View on Android |

| Workspace Access | Security Model | Ideal Use Case |
| :--- | :--- | :--- |
| **Quick Scratchpad (Guest)** | LocalStorage + IP SHA-256 (`6-min` TTL backup) | Zero-login daily scratch notes that survive reloads |
| **Keyword Space** | Zero password (SHA-256 hashed keyword) | Shared-by-keyword everyday notes across devices |
| **Email + Password** | NextAuth v4 JWT + `bcryptjs` + MongoDB | Private persistent notes synced across all devices |
| **Google OAuth** | NextAuth Google Provider + MongoDB | One-click private workspace for sensitive notes |

---

## Tech Stack & Key Technologies

| Domain / Layer | Technology | Role in FloatingNote |
| :--- | :--- | :--- |
| **Framework & UI** | [Next.js 16](https://nextjs.org/) (`16.2.9` App Router, Turbopack), [React 19](https://react.dev/) | Server routes, `/floating` popup route, and fast client rendering |
| **Language & Styling** | [TypeScript 5](https://www.typescriptlang.org/) & [Tailwind CSS 4](https://tailwindcss.com/) | Strict type safety and balanced monochromatic Light/Dark tokens (`globals.css`) |
| **Editor & Math** | [TipTap 3](https://tiptap.dev/) & [KaTeX](https://katex.org/) | Shared rich-text extensions, compressed image paste, raw `MD`, and `$LaTeX$` nodes |
| **Floating Engine** | `Document Picture-in-Picture API`, `BroadcastChannel`, PWA `beforeinstallprompt` | Desktop Always-on-Top portals, unpinned popups, `0ms` sync, and installable mobile PWA |
| **Client State** | [Zustand 5](https://zustand-demo.pmnd.rs/) (`persist`) | Instant in-memory updates, custom groups, `sortOrder`, and `localStorage` persistence |
| **Auth & Database** | [NextAuth.js v4](https://next-auth.js.org/), `bcryptjs`, [MongoDB / Mongoose 9](https://mongoosejs.com/) | Private accounts, Keyword spaces, and TTL temporary guest notes (+ local memory fallback) |
| **Testing & QA** | Node Built-in Test Runner (`node --test`), TypeScript `tsc`, ESLint 9 | Automated unit verification in [`src/lib/core.test.ts`](src/lib/core.test.ts) |

---

## Quick Start & Local Setup

```bash
# 1. Clone the repository
git clone https://github.com/inbox-hasibur/FloatingNote.git
cd FloatingNote

# 2. Install dependencies
npm install

# 3. Create .env.local (for MongoDB, NextAuth, Google OAuth)
# Add MONGODB_URI, NEXTAUTH_SECRET, NEXTAUTH_URL, NEXT_PUBLIC_SITE_URL, GOOGLE_ID, GOOGLE_SECRET

# 4. Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. Guest mode runs cleanly out of the box using `localStorage` and [`temp-server.ts`](src/lib/temp-server.ts) in-memory fallback even before configuring `.env.local`.

### Environment Variables (`.env.local` / Vercel)

- `MONGODB_URI` — MongoDB connection string (required for persisted Keyword, Account, and MongoDB Temp storage)
- `NEXTAUTH_SECRET` — Session signing secret (auto-falls back cleanly during local dev if unset)
- `NEXTAUTH_URL` — Base URL (`http://localhost:3000` locally or production domain)
- `NEXT_PUBLIC_SITE_URL` — Canonical public URL for SEO, sitemap, OpenGraph & JSON-LD (`https://floatingnote.vercel.app` or custom domain)
- `GOOGLE_ID` & `GOOGLE_SECRET` — Optional Google OAuth credentials

### Verification Commands

```bash
npm test              # Run unit tests (src/lib/core.test.ts)
npx tsc --noEmit      # TypeScript check
npm run lint          # ESLint check
npm run build         # Production Next.js Turbopack build
```

---

## Privacy, Architecture & Browser Constraints

- **Monochromatic Theme & Privacy Clarity:** Everyday passwordless Keyword notes display clear non-sensitive advisories and remain isolated from Email/Google private workspaces.
- **Browser Security Origin Strip:** Chrome and Edge enforce a thin anti-phishing origin header (`https://floatingnote.vercel.app`) on external `Document Picture-in-Picture` and popup windows that browser JS/Wasm cannot remove; FloatingNote keeps only one clean canvas layer below it to avoid stacked chrome.
- **Full Technical Reference:**
  - [`docs/about_project.md`](docs/about_project.md) — Problem statement, architecture decisions, database overview & folder tree
  - [`docs/codebase_map.md`](docs/codebase_map.md) — Dependency matrix, symbol contracts, execution flows & extension guide
  - [`docs/backlog.md`](docs/backlog.md) — SRS checklist, backlog & sprint history
  - [`docs/ChangeLog.md`](docs/ChangeLog.md) — Chronological release changelog

---

## Developer & Credits

- **Developed By:** [IncodeBD](https://incodebd.com) (Hasibur)
- **Android Floating Overlay APK:** [Download Latest APK](https://github.com/inbox-hasibur/FloatingNote/releases/download/android-latest/FloatingNote-Android.apk)
- **Live App:** [floatingnote.vercel.app](https://floatingnote.vercel.app)
- **Guide & FAQ:** [floatingnote.vercel.app/guide](https://floatingnote.vercel.app/guide)
