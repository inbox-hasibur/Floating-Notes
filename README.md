# Floating Notes (`FloatNote`) - Always-On-Top Notes, Anywhere

**URL:** [https://floating-notes.vercel.app/](https://floating-notes.vercel.app/)

Floating Notes is a lightweight, responsive note-taking app inspired by floating live-score widgets. Pop any note out into a resizable **Always-on-Top** Picture-in-Picture window so your notes stay visible side by side while you work in other apps, and access them across devices with **6-minute IP Temporary Spaces**, zero-password **Keyword** spaces, or private **Email / Google** accounts.

---

## Key Features

**Always-On-Top Floating Widget**
- **Document Picture-in-Picture (Chromium):** One click on **Float On Top** launches a real OS-level always-on-top window you can resize, cycle between notes, toggle minimal toolbar mode, and place anywhere over other apps.
- **Cross-Browser Popup & Mobile Mini-Pad:** Automatically falls back to a standalone `/floating` popup window on non-PiP desktop browsers and a draggable/collapsible/resizable in-viewport mini-pad on mobile screens.
- **Instant Bidirectional Sync:** Edits sync immediately between the main workspace and floating note.

**Four Flexible Access Modes**
- **Temporary 6-Min IP Space (Zero Keyword, Zero Login):** Instant ephemeral scratchpad tied to your current network IP that auto-deletes after 6 minutes with a live countdown timer.
- **Keyword Quick Access (No Password):** Type a unique keyword and hit Enter to access everyday notes from any device without creating an account. *(Best for non-sensitive everyday notes; anyone entering the same keyword can view/edit that space.)*
- **Email + Password & Google OAuth:** Private authenticated accounts via NextAuth + MongoDB.
- **Local-First Offline Mode:** Start writing immediately in `localStorage` with optional merge when entering a cloud workspace.

**Advanced Rich-Text, Images, Markdown & LaTeX**
- **Image Paste & Upload:** Paste screenshots (`Ctrl+V`), drop image files, or upload via the toolbar with automatic client-side compression.
- **Full Markdown (`.md`) Support:** Auto-convert pasted Markdown, import/drop `.md` files, toggle between Rich WYSIWYG and Raw `MD` editing, copy as `.md`, or export `.md` / `.txt` / `.html`.
- **LaTeX Math (`KaTeX`):** Write inline (`$E=mc^2$`) or display block (`$$...$$`) equations with click-to-edit LaTeX previews.
- **Mobile Responsive & Dual Themes:** Responsive mobile drawer + scrollable toolbar, plus Dark and Light themes (`next-themes`) and PWA manifest.

---

## Tech Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, `lucide-react`
- **Editor & Math:** TipTap (`StarterKit`, `Placeholder`, `Underline`, `Image`), custom LaTeX nodes + `katex`
- **State Management:** Zustand (`persist` to `localStorage`) + `BroadcastChannel`
- **Auth:** NextAuth.js v4 (`CredentialsProvider`, `GoogleProvider`, `@auth/mongodb-adapter`)
- **Database:** MongoDB + Mongoose (with TTL index + local in-memory fallback for 6-min temporary notes)

---

## Environment Setup

Copy `.env.example` to `.env.local` and configure:
- `MONGODB_URI`
- `NEXTAUTH_SECRET`
- `NEXTAUTH_URL`
- `GOOGLE_ID` & `GOOGLE_SECRET` (optional, for Google sign-in)
