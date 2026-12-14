# Floating Notes (`FloatNote`) - Always-On-Top Notes, Anywhere

**URL:** [https://floating-notes.vercel.app/](https://floating-notes.vercel.app/)

Floating Notes is a lightweight, responsive note-taking app inspired by floating live-score widgets. Pop any note out into a slim **Always-on-Top** Picture-in-Picture window or a **100% bezelless in-app floating card**, paste screenshots, write Markdown or LaTeX math, start writing immediately without login (surviving reloads and tabs), or sync across devices via **Keyword**, **Email**, or **Google**.

---

## Key Features

**Always-On-Top Floating Experience**
- **Document Picture-in-Picture (`Float`):** One click opens an OS-level always-on-top floating card styled cleanly with a 34px header, collapsible `Aa` formatting bar, note cycle controls, and live keystroke sync with the main editor across all desktop apps.
- **Cross-Browser & Mobile Fallbacks:** Automatically uses a standalone `/floating` popup window on non-PiP desktop browsers and a draggable/collapsible/resizable in-viewport card on mobile screens.

**Zero-Friction Guest Notes & Three Access Options**
- **Start Writing Immediately:** Click **New Note** without signing in; temporary guest notes stay preserved across reloads and tabs via `localStorage` and silent IP-scoped background sync.
- **Keyword Quick Access (No Password):** Type a unique keyword and hit Enter to access everyday notes from any device without creating an account. *(Best for non-sensitive everyday notes; anyone entering the same keyword can view/edit that space.)*
- **Email + Password & Google OAuth:** Private authenticated accounts via NextAuth + MongoDB.

**Advanced Rich-Text, Images, Markdown & LaTeX**
- **Image Paste & Upload:** Paste screenshots (`Ctrl+V`), drop image files, or upload via the toolbar with automatic client-side compression.
- **Full Markdown (`.md`) Support:** Auto-convert pasted Markdown, import/drop `.md` files, toggle between Rich WYSIWYG and Raw `MD` editing, copy as `.md`, or export `.md` / `.txt` / `.html`.
- **LaTeX Math (`KaTeX`):** Write inline (`$E=mc^2$`) or display block (`$$...$$`) equations with click-to-edit previews.
- **Mobile Responsive & Dual Themes:** Slide-over mobile drawer, scrollable toolbar, Dark/Light themes (`next-themes`), and PWA manifest.

---

## Tech Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, `lucide-react`
- **Editor & Math:** TipTap (`StarterKit`, `Placeholder`, `Underline`, `Image`), custom LaTeX nodes + `katex`
- **State Management:** Zustand (`persist` to `localStorage`) + `BroadcastChannel`
- **Auth:** NextAuth.js v4 (`CredentialsProvider`, `GoogleProvider`, `@auth/mongodb-adapter`)
- **Database:** MongoDB + Mongoose (with TTL index + local in-memory fallback for background guest notes)

---

## Environment Setup

Copy `.env.example` to `.env.local` and configure:
- `MONGODB_URI`
- `NEXTAUTH_SECRET`
- `NEXTAUTH_URL`
- `GOOGLE_ID` & `GOOGLE_SECRET` (optional, for Google sign-in)
