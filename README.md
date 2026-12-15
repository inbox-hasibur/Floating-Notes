# Floating Notes (`FloatNote`) - Always-On-Top Notes, Anywhere

**URL:** [https://floating-notes.vercel.app/](https://floating-notes.vercel.app/)

Floating Notes is a lightweight, responsive pure-web & PWA note-taking app inspired by Windows Sticky Notes and live floating sports score capsules. Pop any note out into a clean **Always-on-Top** floating window across desktop apps or over mobile apps via Picture-in-Picture, paste screenshots, write Markdown or LaTeX math, start writing immediately without login (surviving reloads and tabs), or sync across devices via **Keyword**, **Email**, or **Google**.

---

## Key Features

**Always-On-Top Floating Experience (Desktop & Mobile)**
- **Single-Layer Document Picture-in-Picture (Desktop):** One click on **Float** opens an OS-level always-on-top window without redundant stacked titlebars—just the browser's thin origin strip and your clean note canvas with inline title, hover-only quick controls (`< >`, **Pin/Unpin**, `T` toolbar toggle, Copy `.md`), and live keystroke sync with the main editor.
- **Pin / Unpin & Multiple Floating Windows:** Default floating stays pinned Always-on-Top; click **Unpin** to convert cleanly into an unpinned `/floating` window, or open **2+ floating note windows** simultaneously from `FloatingDock` or any sidebar note card (`ExternalLink`) with instant cross-window sync.
- **Mobile Interactive Pad & Cross-App Video PiP:** On mobile, **Float** opens a draggable, corner-resizable floating card (`FloatingMiniPad`) with a **Pin Over Apps** (`PictureInPicture2`) action that streams your note onto a live `<canvas>` into OS `<video>` Picture-in-Picture over other phone apps.
- **Installable PWA (`window-controls-overlay`):** Install from Chrome/Edge ("Install page as app") or Android Chrome ("Add to Home Screen") for a clean standalone window.

**Organization, Zero-Friction Guest Notes & Three Access Options**
- **Note Groups & Drag-and-Drop Sorting:** Organize notes into collapsible custom groups (or keep them Ungrouped), reorder notes inside any group or ungrouped list by dragging (or using the touch Move/Up/Down menu), and switch groups right from the editor.
- **Start Writing Immediately:** Click **New Note** without signing in; temporary guest notes persist across reloads and tabs via `localStorage` and silent IP-scoped background sync.
- **Keyword Quick Access (No Password):** Type a unique keyword and hit Enter to access everyday notes from any device without creating an account. *(Best for non-sensitive everyday notes; anyone entering the same keyword can view/edit that space.)*
- **Email + Password & Google OAuth:** Private authenticated accounts via NextAuth + MongoDB.

**Advanced Rich-Text, Images, Markdown & LaTeX**
- **Image Paste & Upload:** Paste screenshots (`Ctrl+V`), drop image files, or upload via the toolbar with automatic client-side compression.
- **Full Markdown (`.md`) Support:** Auto-convert pasted Markdown, import/drop `.md` files, toggle between Rich WYSIWYG and Raw `MD` editing, copy as `.md`, or export `.md` / `.txt` / `.html`.
- **LaTeX Math (`KaTeX`):** Write inline (`$E=mc^2$`) or display block (`$$...$$`) equations with click-to-edit previews.

---

## Tech Stack

- **Frontend & PWA:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, `lucide-react`, PWA `manifest.json` (`window-controls-overlay`)
- **Editor & Math:** TipTap (`StarterKit`, `Placeholder`, `Underline`, `Image`), custom LaTeX nodes + `katex`
- **Floating & Mobile PiP:** Document Picture-in-Picture API, `BroadcastChannel`, `HTMLCanvasElement.captureStream()` -> `<video>` PiP
- **State Management:** Zustand (`persist` to `localStorage`)
- **Auth & DB:** NextAuth.js v4 (`CredentialsProvider`, `GoogleProvider`, `@auth/mongodb-adapter`), MongoDB + Mongoose (with local in-memory fallback for background guest notes)

---

## Environment Setup

Copy `.env.example` to `.env.local` and configure:
- `MONGODB_URI`
- `NEXTAUTH_SECRET`
- `NEXTAUTH_URL`
- `GOOGLE_ID` & `GOOGLE_SECRET` (optional, for Google sign-in)
