# Floating Notes (`FloatNote`) - Always-On-Top Notes, Anywhere

**URL:** [https://floating-notes.vercel.app/](https://floating-notes.vercel.app/)

Floating Notes is a lightweight, responsive note-taking app inspired by floating live-score widgets. Pop any note out into a resizable **Always-on-Top** Picture-in-Picture window so your notes stay visible side by side while you work in other apps, and access them across devices with zero-password **Keyword** mode or private **Email / Google** accounts.

---

## Key Features

**Always-On-Top Floating Experience**
- **Document Picture-in-Picture (Chromium):** One click on **Float On Top** launches a real OS-level always-on-top window you can resize and place anywhere over other apps.
- **Cross-Browser Popup & Mobile Mini-Pad:** Automatically falls back to a standalone `/floating` popup window on non-PiP desktop browsers and a draggable/resizable in-viewport mini-pad on mobile screens.
- **Instant Bidirectional Sync:** Edits sync immediately between the main workspace and the floating note.

**Three Flexible Access Modes**
- **Keyword Quick Access (No Password):** Type a unique keyword and hit Enter to access everyday notes from any device without creating an account. *(Best for non-sensitive everyday notes; anyone who enters the same keyword can view/edit that space.)*
- **Email + Password:** Private account registration and login (`bcryptjs` + NextAuth).
- **Google OAuth:** One-click Google sign-in for private cross-device notes.
- **Local-First Offline Mode:** Start writing immediately in `localStorage` with one-click merge when connecting to a Keyword or Account workspace.

**Calm Rich-Text Workspace**
- **TipTap Editor:** Bold, italic, underline, headings (H1/H2/H3), bullet/numbered lists, blockquotes, code blocks, and undo/redo.
- **Organization & Search:** Live sidebar search by title, content, or tags, pin-to-top notes, color accents, and word/character count.
- **Multi-Format Export:** Download notes as Markdown (`.md`), Plain Text (`.txt`), or standalone HTML (`.html`).
- **Mobile Responsive & Dual Themes:** Responsive mobile drawer + scrollable toolbar, plus Dark and Light themes (`next-themes`) and PWA manifest.

---

## Tech Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, `lucide-react`
- **Editor:** TipTap (`@tiptap/react`, `StarterKit`, `Placeholder`, `Underline`)
- **State Management:** Zustand (`persist` to `localStorage`) + `BroadcastChannel`
- **Auth:** NextAuth.js v4 (`CredentialsProvider`, `GoogleProvider`, `@auth/mongodb-adapter`)
- **Database:** MongoDB + Mongoose

---

## Environment Setup

Copy `.env.example` to `.env.local` and configure:
- `MONGODB_URI`
- `NEXTAUTH_SECRET`
- `NEXTAUTH_URL`
- `GOOGLE_ID` & `GOOGLE_SECRET` (optional, for Google sign-in)
