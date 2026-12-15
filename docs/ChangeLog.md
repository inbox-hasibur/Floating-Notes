# Changelog

All notable project changes for **Floating Notes (`FloatNote`)** are documented in this file.

## Unreleased

### Added
- **WebAPK PWA Icons, Service Worker & Mobile Pop-up Flow (`manifest.json`, `public/sw.js`, `src/lib/pwa.ts`, `MobileFloatModal.tsx`, `/floating/page.tsx`):** Generated crisp monochrome `192x192`, `512x512`, `maskable` (`512x512`), and `180x180` Apple touch PNG icons, added `public/sw.js` and global `usePwaStatus()` hook (`beforeinstallprompt` + `display-mode: standalone`), replaced mobile auto-MiniPad duplication with `MobileFloatModal.tsx` (rendered via `createPortal` to `document.body` to escape sticky header `backdrop-filter` clipping, with 1-tap PWA install + Android/Samsung Pop-up View guide + **Clean Pop-up Canvas** launcher), and added immediate RAF hydration + `← Notes` cloud-flushed navigation in `/floating/page.tsx`.
- **Word-Style Heading (`H1–H6`) & Font Size Controls (`FontHeadingControls.tsx`, `editorExtensions.ts`, `globals.css`, `markdownHelper.ts`, `exporter.ts`):** Added a shared `Normal / H1–H6` heading dropdown and editable pixel **Font Size** combobox (`px` input + preset list using `@tiptap/extension-text-style`) across both `Editor.tsx` and `FloatingToolbar.tsx`, plus H4–H6 CSS typography and Markdown parsing/export support.
- **Image Resize & Delete Controls (`src/lib/imageExtension.tsx`):** Extended TipTap `Image` with a custom monochrome `NodeView` supporting bottom-right pointer drag-resize, quick `25%` / `50%` / `100%` preset buttons, and a `×` remove button on every pasted/dropped image across desktop and mobile.
- **PWA Install Prompt (`Sidebar.tsx`):** Captured `beforeinstallprompt` to surface a crisp 1-tap `Install` bar in the sidebar when available so mobile users can run the editable PWA in Android Pop-up View / Split Screen.
- **70% SEO + 30% GEO Foundation & `IncodeBD` Attribution:** Added centralized [site.ts](src/lib/site.ts) (`NEXT_PUBLIC_SITE_URL`-ready for future custom domain), [robots.ts](src/app/robots.ts) (explicitly permitting search & AI bots on `/` & `/guide` while disallowing `/api/` and `/floating`), static SSR [guide/page.tsx](src/app/guide/page.tsx), `noindex` [floating/layout.tsx](src/app/floating/layout.tsx), [public/llms.txt](public/llms.txt), upgraded OpenGraph/Twitter preview metadata + unified JSON-LD `@graph` (`WebSite`, `Organization` for `IncodeBD`, `SoftwareApplication`, `FAQPage`) in `layout.tsx`, updated `sitemap.ts`, semantic `<h1>` welcome hierarchy in `Editor.tsx`, and `Developed by IncodeBD` attribution across the app and `README.md`.
- **README UI Preview Screenshot (`public/preview.png`):** Captured a 2x Retina showcase screenshot of the dark monochrome FloatNote workspace with Edge-style groups, rendered KaTeX equations, and the Always-on-Top floating window hovering cleanly over the workspace, embedded in `README.md`.
- **Direct Mobile Float -> Single OS Video PiP (`canvasPiP.ts`, `FloatingDock.tsx`):** Added shared global Video PiP helpers (`openGlobalCanvasPiP`, `updateGlobalCanvasPiP`, `closeGlobalCanvasPiP`, `subscribeGlobalCanvasPiP`) with immediate `requestFrame` + 1000ms heartbeat and large legible `34px`/`28px` canvas typography. Tapping **Float** on Mobile Chrome now opens **only** the OS-level Video Picture-in-Picture window when supported (only falling back to `FloatingMiniPad` if OS Video PiP fails/is unsupported), preventing duplicate floating windows while still syncing live edits from Chrome.
- **Edge-Style Tab Group Naming & Colors (`Sidebar.tsx`, `Editor.tsx`, `useNoteStore.ts`):** Added Microsoft Edge–style named group pills with customizable color dots (`groupColors` persisted cleanly across renames/deletes) and vertical left rails tying grouped notes together. Click any group pill to rename (`Name this group...`) or pick a color, right-click any note card (or open `FolderInput`) to add/move straight into a new named group, or create & name groups directly from the inline selector in `Editor.tsx` (`+ New group...`).
- **Sidebar Grouping & Drag-and-Drop Sorting:** Added `group` and `sortOrder` across `Note.ts`, `note-mapper.ts`, `temp-server.ts`, `migrate.ts`, `useNoteStore.ts`, `workspaceActions.ts`, and all `/api/notes`, `/api/keyword/notes`, `/api/temp/notes` endpoints. Users can create/rename/delete collapsible groups, add notes straight into groups, drag-and-drop notes to sort within groups, sort Ungrouped notes, or move notes between groups and Ungrouped (with a mobile touch Move/Up/Down menu in `Sidebar.tsx` and an inline group selector in `Editor.tsx`).
- **Floating Pin / Unpin Control:** Added a `Pin` button beside `T` and `Copy` inside `FloatingPiPContent.tsx` and `src/app/floating/page.tsx`. Default floating mode stays pinned Always-on-Top (Document PiP); clicking **Unpin** seamlessly hands off geometry into an unpinned `/floating` popup window without stealing OS focus, and clicking **Pin** inside a popup surfaces a 1-click **Pin on top** promotion pill in `FloatingDock.tsx`.
- **Multi-Window Floating (2+ Notes):** Added `openPopupsRef` / `openPopupIds` multi-window tracking and an **Open another floating window** (`ExternalLink`) button in `FloatingDock.tsx` (with `Dock (N)` batch close), plus 1-click `ExternalLink` popup launch on every desktop note card in `Sidebar.tsx`. Extended `workspaceActions.ts` and `Editor.tsx` (`applyIncoming`) so edits to any floating note stay synchronized at `0ms` across all windows.
- **Mobile Cross-App Canvas-to-Video PiP (`src/lib/canvasPiP.ts`):** Streams the active note via an offscreen `<canvas>` (`captureStream`) and `<video>.requestPictureInPicture()` from `FloatingMiniPad.tsx` so mobile users (Android/iOS) can pin a live-updating read-only note over other apps without installing a binary.
- **PWA App Icon & Window Controls Overlay:** Added `public/icon.svg`, updated `public/manifest.json` with `"display_override": ["window-controls-overlay", "standalone"]`, and aligned `src/app/layout.tsx` + `src/app/sitemap.ts` metadata to `https://floating-notes.vercel.app`.

### Removed / Simplified
- **Removed Dummy Mobile Video PiP Hack (`src/lib/canvasPiP.ts`):** Deleted the read-only canvas-to-video PiP stream and updated `FloatingDock.tsx` + `FloatingMiniPad.tsx` so mobile Float uses the interactive in-app `FloatingMiniPad` while PC keeps full cross-app Always-on-Top Document PiP + `/floating` multi-window support.
- **Pure Black & White Monochrome Theme & Copy/Layer Logo:** Replaced residual blue (`#2563eb` / `#3b82f6`) theme tokens with pure zinc black-and-white (`#09090b` / `#fafafa`) across `globals.css`, `mathExtension.tsx`, `exporter.ts`, `Editor.tsx`, and `public/manifest.json`, and simplified `public/icon.svg` + `Sidebar.tsx` brand badge to a crisp overlapping Copy/Layers icon.
- **README Overhaul (`README.md`):** Rebuilt `README.md` with centered hero badges, live launch button, Problem & Solution overview, Floating/Access tables, complete Tech Stack table, quick setup instructions, verification commands, and docs links.
- **Monochromatic Quick-Access & Floating Theme Polish:** Redesigned `WorkspaceModal.tsx` with a crisp high-contrast segmented tab switcher (`Keyword` / `Email` / `Google`), restrained monochromatic advisory and merge banners, inverted theme-matched CTA buttons, and consistent monochromatic accents across `FloatingPiPContent.tsx`, `/floating/page.tsx`, `FloatingMiniPad.tsx`, `FloatingToolbar.tsx`, `FloatingDock.tsx`, `Sidebar.tsx`, and `Editor.tsx`.
- **Replaced Sidebar Note Pinning with Grouping:** Removed per-note pin toggles from `Sidebar.tsx` and `Editor.tsx` so sidebar organization uses groups + custom drag-and-drop sort order, while keeping OS Always-on-Top Pin dedicated to floating windows.
- **Eliminated Mid Header Layer in Floating Views:** Removed the redundant `34px` secondary bar (`⋮⋮`, horizontal border, duplicate `X`) from `FloatingPiPContent.tsx` and `src/app/floating/page.tsx`. Title and hover-only controls (`< >`, `Pin`, `T` toolbar toggle, `Copy`) now sit directly inside the seamless note canvas, avoiding stacked 3-bar chrome underneath the browser's single origin strip.
- **Removed Popup Focus-Stealing Loop:** Replaced the `600ms` `window.focus()` interval in `src/app/floating/page.tsx` with true unpinned OS window behavior plus `BroadcastChannel` lifecycle events (`popup-opened`, `popup-closed`, `request-repin`, `close-popup`).

## 2026-12-15 - Unified Float Button, Seamless Guest Sync & Live Floating Sync (`9cd54e1`, `706972e`, `ab08986`)

### Changed
- Unified the single `Float` (`Layers` icon) button in `FloatingDock.tsx`, updated `copyStylesToWindow()` in `src/lib/floating.ts` to clone exact `<link>`/`<style>` nodes and `body.className` into PiP, removed temporary countdown clutter (`TempCountdown.tsx`) in favor of silent IP-backed guest retention, and implemented instant `0ms` Zustand + `document.hasFocus()` bidirectional floating sync.

## 2026-12-15 - Temporary IP Backend, Image Paste, Markdown & LaTeX (`c37893f`)

### Added
- `src/lib/temp-server.ts` and `/api/temp/notes` (`GET`/`POST`/`PUT`/`DELETE`) with MongoDB TTL index (`expiresAt`) and local in-memory fallback.
- `src/lib/imageHelper.ts` (canvas compression + `Ctrl+V` / drag-drop image paste), `src/lib/markdownHelper.ts` (smart `.md` paste, import, raw `MD` toggle), `src/lib/mathExtension.tsx` (KaTeX `$...$` & `$$...$$` nodes), `src/lib/editorExtensions.ts`, and `src/components/FloatingToolbar.tsx`.

## 2026-12-14 - Redesign, Keyword Spaces & Document PiP Engine (`ebaddef`)

### Added
- Zero-password Keyword workspaces (`/api/keyword/session`, `/api/keyword/notes`, `keyword.ts`, `keyword-server.ts`), Document PiP (`FloatingPiPContent.tsx`), Mobile Mini-Pad (`FloatingMiniPad.tsx`), `WorkspaceModal.tsx`, `WorkspaceCoordinator.tsx`, `workspaceActions.ts`, `core.test.ts`, and `.env.example`.
- `docs/about_project.md`, `docs/backlog.md`, `docs/ChangeLog.md`, `docs/codebase_map.md`, and `AGENTS.md`.

### Removed
- `src/components/FloatingPopup.tsx`.

## 2026-06-25 to 2026-07-01 - Initial Prototype Sprints 2 to 5

### Added
- Initial Next.js 16 + TipTap + Zustand + MongoDB/NextAuth app, `/api/notes`, `/api/register`, exporter, dual theme setup, and `public/manifest.json`.
