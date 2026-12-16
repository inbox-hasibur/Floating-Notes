<div align="center">
  <img src="public/icon.svg" alt="FloatingNote Logo" width="84" height="84" />
  <h1>FloatingNote</h1>
  <p><sub>Developed by <a href="https://incodebd.com"><strong>IncodeBD</strong></a></sub></p>

  <p>
    <a href="https://floatingnote.vercel.app"><img src="https://img.shields.io/badge/Live_App-floatingnote.vercel.app-18181B?style=flat-square&logo=vercel" alt="Live App" /></a>
    <a href="https://github.com/inbox-hasibur/FloatingNote/releases/download/android-latest/FloatingNote-Android.apk"><img src="https://img.shields.io/badge/Android_APK-v1.0.4-3DDC84?style=flat-square&logo=android&logoColor=white" alt="Android APK v1.0.4" /></a>
    <a href="https://nextjs.org"><img src="https://img.shields.io/badge/Next.js-16%20Turbopack-000000?style=flat-square&logo=next.js" alt="Next.js" /></a>
    <a href="https://react.dev"><img src="https://img.shields.io/badge/React-19-20232A?style=flat-square&logo=react" alt="React 19" /></a>
    <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-5.0-3178C6?style=flat-square&logo=typescript" alt="TypeScript" /></a>
    <a href="https://tailwindcss.com"><img src="https://img.shields.io/badge/Tailwind_CSS-4.0-38B2AC?style=flat-square&logo=tailwind-css" alt="Tailwind CSS" /></a>
    <a href="https://tiptap.dev"><img src="https://img.shields.io/badge/TipTap-Rich%20%2B%20LaTeX-111827?style=flat-square" alt="TipTap & KaTeX" /></a>
    <a href="https://www.mongodb.com"><img src="https://img.shields.io/badge/MongoDB-Mongoose_9-47A248?style=flat-square&logo=mongodb&logoColor=white" alt="MongoDB" /></a>
    <img src="https://img.shields.io/badge/PWA-Installable-5A0FC8?style=flat-square&logo=pwa&logoColor=white" alt="PWA Installable" />
  </p>

  <h3>Free Online Sticky Notes &amp; Always-On-Top Floating Notes — Desktop, PWA &amp; Android APK.</h3>

  <p>
    Float notes over any app on desktop or Android, open 2+ synced windows side-by-side, organize with Edge-style colored groups, paste resizable screenshots, or write Markdown and LaTeX math.<br />
    Start writing immediately with zero login, or sync anywhere using a Keyword, Email, or Google.
  </p>

  <p>
    <a href="https://floatingnote.vercel.app">
      <img src="https://img.shields.io/badge/Launch%20FloatingNote-floatingnote.vercel.app-09090B?style=for-the-badge&logo=vercel&logoColor=white" alt="Launch FloatingNote Web App" />
    </a>
    &nbsp;
    <a href="https://github.com/inbox-hasibur/FloatingNote/releases/download/android-latest/FloatingNote-Android.apk">
      <img src="https://img.shields.io/badge/Download%20Android%20APK-v1.0.4-18181B?style=for-the-badge&logo=android&logoColor=white" alt="Download Android APK" />
    </a>
  </p>

  <br />

  <a href="https://floatingnote.vercel.app">
    <img src="https://raw.githubusercontent.com/inbox-hasibur/FloatingNote/main/public/preview.png?v=dark3" alt="FloatingNote Dark Mode Workspace and Always-on-Top Floating Window Preview" width="900" />
  </a>
</div>

---

## Why FloatingNote? (Problem & Solution)

- **The Problem:** Traditional web note apps (like Google Keep) stay trapped inside browser tabs instead of hovering side-by-side over code editors, lectures, videos, or meetings—and force account login just to jot down a quick memo, risking lost notes across tab reloads.
- **The Solution:** Inspired by Windows Sticky Notes and pinned live sports score capsules, **FloatingNote** runs cleanly in a Light-first monochrome UI across desktop and mobile. Pop a single-layer **Always-on-Top** note out on desktop via **Document Picture-in-Picture**, drag the installed Desktop PWA smoothly from its header bar (`window-controls-overlay`), or install the **Android Companion APK** for 1-tap `SYSTEM_ALERT_WINDOW` overlays and collapsible FIFA-style capsules over any app.

---

## Key Features

- **Single-Layer Always-on-Top Floating + Header Theme Switcher:** Clean inline canvas directly underneath Chromium's thin origin bar or native Android drag handle—no redundant middle header bar—with quiet controls (`< >`, `Pin/Unpin`, `T` formatting toggle, **Light/Dark toggle**, and `Copy .md`).
- **Native Android Floating Overlay APK (`v1.0.4`):** Install [`FloatingNote-Android.apk`](https://github.com/inbox-hasibur/FloatingNote/releases/download/android-latest/FloatingNote-Android.apk) for true cross-app floating on Android (`SYSTEM_ALERT_WINDOW`): switch between editable `10dp` shadowless overlay cards and collapsible monochrome capsule bubbles, toggle `Type` / `Pass` focus or Light/Dark mode right from the card top bar, and enjoy full safe-area punch-hole & navigation bar clearance.
- **Draggable Desktop PWA & Multi-Window (`2+`):** Install directly from Chrome/Edge (`window-controls-overlay`), drag the app window seamlessly across either top bar (`-webkit-app-region: drag`), click **Unpin** to detach into `/floating` windows preserving geometry, or monitor `2+` floating windows with `0ms` live sync.
- **Edge-Style Groups & Drag-and-Drop Sorting:** Create custom colored group pills, rename/recolor inline, reorder notes by dragging inside groups or Ungrouped lists, or move via context/touch menus.
- **Word-Style Toolbar, Resizable Images, Markdown & LaTeX:** Switch headings (`Normal / H1–H6`), pick or type exact `px` **Font Sizes**, paste/drop screenshots with **corner drag-resize**, `25%`/`50%`/`100%` presets & **`×` delete**, edit raw **MD**, render `$LaTeX$` (`KaTeX`), and export `.md` / `.txt` / `.html`.
- **Instant Guest Scratchpad + Quick Sign In (Keyword / Email / Google):** Temporary guest notes survive reloads via `localStorage` + silent 6-minute IP backup (`/api/temp/notes`), or connect anytime to **Keyword** (no password), **Email + Password**, or **Google OAuth** with 1-click **Sign Out** right on the sidebar.

---

## Floating Surfaces & Access Modes

| Mode / Surface | Platform | Behavior & Best For |
| :--- | :--- | :--- |
| **Document PiP (Default Float)** | Desktop Chrome / Edge | OS-level Always-on-Top single-layer editor with live Light/Dark & Pin/Unpin |
| **Normal Popup (`/floating`)** | Desktop (Unpinned / Firefox) | Regular unpinned OS windows; open `2+` synced notes side-by-side |
| **Installed Desktop PWA** | Windows / macOS (Chrome/Edge) | Standalone `window-controls-overlay` app with native header drag bar |
| **Android Floating APK (`v1.0.4`)** | Android 8.0+ | `SYSTEM_ALERT_WINDOW` editable card & collapsible capsule bubble over any app |
| **Clean Pop-up View / Mini-Pad** | Android Browsers / iOS Safari | Safe-area (`env(safe-area-inset-*)`) PWA / `/floating?mobile=1` Pop-up View + touch Mini-Pad |

| Workspace Access | Security Model | Ideal Use Case |
| :--- | :--- | :--- |
| **Instant Guest Scratchpad** | `localStorage` + IP SHA-256 (`6-min` TTL backup) | Zero-login daily memos that survive reloads and tab switches |
| **Keyword Space** | Zero password (SHA-256 hashed keyword) | Shared-by-keyword everyday notes across devices |
| **Email + Password** | NextAuth v4 JWT + `bcryptjs` + MongoDB | Private persistent notes synced across all devices |
| **Google OAuth** | NextAuth Google Provider + MongoDB | One-click private workspace for sensitive notes |

---

## Tech Stack & Key Technologies

| Domain / Layer | Technology | Role in FloatingNote |
| :--- | :--- | :--- |
| **Framework & UI** | [Next.js 16](https://nextjs.org/) (`16.2.9` App Router, Turbopack), [React 19](https://react.dev/) | Server routes, `/floating` popup route, SEO/GEO routes, and fast client rendering |
| **Language & Styling** | [TypeScript 5](https://www.typescriptlang.org/) & [Tailwind CSS 4](https://tailwindcss.com/) | Strict type safety, safe-area/WCO tokens (`globals.css`), and Light-default monochrome UI |
| **Editor & Math** | [TipTap 3](https://tiptap.dev/) & [KaTeX](https://katex.org/) | Word `H1–H6` & `px` font sizing, resizable/deletable image NodeViews, raw `MD`, and `$LaTeX$` |
| **Floating & PWA Engine** | `Document Picture-in-Picture API`, `BroadcastChannel`, PWA `beforeinstallprompt`, `window-controls-overlay` | Always-on-Top portals, unpinned popups, draggable desktop PWA chrome & `0ms` cross-window sync |
| **Android Companion App** | Kotlin, Android SDK 35 (`minSdk 26`, `targetSdk 34`), `SYSTEM_ALERT_WINDOW`, GitHub Actions CI | [`android/`](android) wrapper with physical safe-area spacers, header theme sync & overlay service |
| **Client State** | [Zustand 5](https://zustand-demo.pmnd.rs/) (`persist`) | Instant `0ms` in-memory updates, custom groups, `sortOrder`, and `localStorage` persistence |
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
- **Browser Origin Strip & Native Companion Choice:** Chrome and Edge enforce a thin anti-phishing origin header (`https://floatingnote.vercel.app`) on external `Document Picture-in-Picture` windows (browser JS/Wasm cannot hide it), while Android browsers block web pages from drawing floating overlays—so FloatingNote keeps a crisp single-layer canvas on the web and ships a lightweight [`android/`](android) APK for native over-app floating on mobile.
- **Full Technical Reference:**
  - [`docs/about_project.md`](docs/about_project.md) — Problem statement, architecture decisions, database overview & folder tree
  - [`docs/codebase_map.md`](docs/codebase_map.md) — Dependency matrix, symbol contracts, execution flows & extension guide
  - [`docs/backlog.md`](docs/backlog.md) — SRS checklist, backlog & sprint history
  - [`docs/ChangeLog.md`](docs/ChangeLog.md) — Chronological release changelog

---

## Developer & Credits

- **Developed By:** [IncodeBD](https://incodebd.com) (Hasibur)
- **Android Floating Overlay APK (`v1.0.4`):** [Download Latest APK](https://github.com/inbox-hasibur/FloatingNote/releases/download/android-latest/FloatingNote-Android.apk)
- **Live App:** [floatingnote.vercel.app](https://floatingnote.vercel.app)
- **Guide & FAQ:** [floatingnote.vercel.app/guide](https://floatingnote.vercel.app/guide)
