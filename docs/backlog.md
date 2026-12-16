# Floating Notes - Product Backlog, SRS & Sprint Tracker

**Status Legend:** `[x]` Done | `[ ]` Not yet done

## Section 1: Core Requirements Summary (SRS Checklist)

1. **Pure-Web Always-On-Top Floating Widget (Desktop & Mobile):**
   - Desktop Chromium users float any note in an OS-level Always-on-Top window (`Document Picture-in-Picture` with `disallowReturnToOpener: true`, zero redundant mid-header layer—title and subtle hover pills sit directly inside the note canvas, `T` expands the formatting toolbar only when needed).
   - Non-PiP desktop browsers fall back to `/floating` popup window with the same single-layer clean canvas.
   - Mobile users get the interactive draggable/resizable `FloatingMiniPad.tsx` plus a 1-tap `beforeinstallprompt` PWA install prompt so the full editable app runs in Android Pop-up View or Split Screen above any app.
   - PWA manifest (`public/manifest.json`) supports `"display_override": ["window-controls-overlay", "standalone"]` for desktop/Android app-mode installation without an address bar.
   - Live bidirectional sync (`0ms` Zustand update + `document.hasFocus()` / scoped ref focus guards + `{ emitUpdate: false }`).
2. **Seamless Guest Temporary Notes + 3 Access Options (`WorkspaceModal.tsx`):**
   - Unauthenticated users click **New Note** and write immediately; notes persist across reloads and tabs via `localStorage` + silent IP-scoped background sync (`/api/temp/notes`, 6-min TTL retention).
   - **3 Access Options:** **Keyword (No Password)** for everyday cross-device notes (with privacy warning), **Email + Password**, and **Google OAuth** for private notes, with optional merge of temporary notes.
3. **Advanced Rich Editor (Images, Markdown `.md`, LaTeX Math):**
   - Paste screenshots (`Ctrl+V`), drop images, or upload via `ImagePlus` with automatic canvas compression (`imageHelper.ts`).
   - Smart Markdown paste (`looksLikeMarkdown`), `.md` file import/drop, raw `MD` toggle, Copy `.md`, and `.md`/`.txt`/`.html` export (`markdownHelper.ts`, `exporter.ts`).
   - Inline (`$...$`) and block (`$$...$$`) LaTeX math rendered via KaTeX with click-to-edit NodeViews (`mathExtension.tsx`).
4. **Responsive Design & Quality Gates:**
   - Mobile drawer navigation, `100dvh` layout, horizontally scrollable toolbars, balanced Light/Dark themes, unit tests (`npm test`), TypeScript, ESLint, and production Next.js build.

## Section 2: Product Backlog

**Access Modes, Guest Persistence & Backend**
- [x] Silent IP-scoped temporary guest persistence (`/api/temp/notes`, `src/lib/temp-server.ts`, MongoDB TTL index + in-memory fallback) merged smoothly across reloads and tabs via `WorkspaceCoordinator.tsx`
- [x] Clean 3-tab `WorkspaceModal.tsx` (Keyword with privacy advisory, Email Login/Register, Google OAuth)
- [x] Keyword normalization, validation, strength estimator, and SHA-256 cookie/header resolver (`keyword.ts`, `keyword-server.ts`, `/api/keyword/*`)
- [x] Consolidated `getAuthOptions()` (`src/lib/auth.ts`) with ephemeral local secret guard, normalized email login/register, and conditional Google OAuth
- [x] Unified `workspaceActions.ts` for 0ms instant UI updates + 800ms debounced remote persistence
- [ ] Optional per-note password lock inside private accounts

**Single-Layer Floating Engine, Word Formatting & PWA**
- [x] Eliminated redundant mid header bar in `FloatingPiPContent.tsx` and `/floating/page.tsx` (inline canvas title + hover-only `< >` / `Pin` / `T` / `Copy` pills)
- [x] Floating window **Pin / Unpin** toggle (`FloatingPiPContent.tsx` <-> `/floating` popup) and **Multi-Window (2+)** support via `FloatingDock.tsx` + `Sidebar.tsx` (`ExternalLink`)
- [x] Instant live bidirectional sync (`0ms` Zustand + `BroadcastChannel` `'note-updated'`/`'request-repin'`/`'close-popup'`) across main editor, PiP, popups, and `FloatingMiniPad.tsx`
- [x] Clean mobile interactive `FloatingMiniPad.tsx` + native `beforeinstallprompt` PWA installer in `Sidebar.tsx` (dropped dummy read-only `canvasPiP.ts` video PiP hack)
- [x] Resizable & deletable images (`src/lib/imageExtension.tsx`): drag-resize handle, `25%`/`50%`/`100%` quick presets, and `×` delete button across main editor and floating windows
- [x] Word-style formatting controls (`src/components/FontHeadingControls.tsx`): `Normal / H1–H6` heading dropdown and editable `px` **Font Size** input + presets (`@tiptap/extension-text-style`)
- [x] PWA `public/icon.svg` (minimal monochrome Copy/Layers emblem), `public/preview.png` README showcase capture, and `public/manifest.json` (`#09090b`, `window-controls-overlay`, `standalone`)
- [x] Pure Black & White / Obsidian Monochrome CSS tokens (`globals.css`) across main app, editor, sidebar, modal, math blocks, and HTML exports
- [x] Document PiP `<base>` origin injection & full `<link>`/`<style>` cloning (`copyStylesToWindow()`)
- [ ] Optional companion Rust/Tauri WebView2 binary pointing at `https://floating-notes.vercel.app` for frameless no-link-bar capsule windows on desktop

**Advanced Editor (Image Paste, Markdown `.md`, LaTeX)**
- [x] Image paste (`Ctrl+V`), drag/drop, upload, resize/delete controls, and client compression (`imageHelper.ts` + `imageExtension.tsx`)
- [x] Smart Markdown paste conversion (`#`–`######`), `.md` file import/drop, Raw `MD` toggle, and H1–H6 / LaTeX / image `.md` export (`markdownHelper.ts`, `exporter.ts`)
- [x] KaTeX `InlineMath` (`$...$`) and `BlockMath` (`$$...$$`) TipTap extensions with click-to-edit UI (`mathExtension.tsx`)
- [ ] Table extension and syntax-highlighted code blocks (Lowlight/Shiki)

**UI/UX, Organization, Tests & Verification**
- [x] Sidebar **Folder Grouping System & Drag-and-Drop Reordering** (`group` & `sortOrder` synced across local, Temp, Keyword, and Account workspaces, plus touch move/reorder menu, replacing sidebar note pinning while keeping floating-window Always-on-Top Pin)
- [x] Cohesive **Monochromatic Theme Redesign** across `WorkspaceModal.tsx` (high-contrast segmented Access tabs, restrained advisory cards, inverted monochrome CTAs), `Sidebar.tsx` Access card, `Editor.tsx` welcome screen, and floating panels (`FloatingPiPContent.tsx`, `/floating/page.tsx`, `FloatingMiniPad.tsx`, `FloatingToolbar.tsx`, `FloatingDock.tsx`)
- [x] Balanced Light & Dark tokens (`globals.css`), mobile drawer (`Sidebar.tsx`), and redesigned `Editor.tsx`
- [x] Unit test suite (`src/lib/core.test.ts`), `tsc --noEmit`, `eslint`, and `next build`
- [x] Technical SEO (70%) + Generative Engine Optimization / GEO (30%): `src/lib/site.ts`, rich metadata + canonical + OpenGraph (`public/preview.png`), `robots.ts`, `sitemap.ts`, `floating/layout.tsx` (`noindex`), `public/llms.txt`, JSON-LD `@graph` (`WebSite`, `Organization: IncodeBD`, `SoftwareApplication`, `FAQPage`), semantic `<h1>` + `/guide` SSR FAQ page
- [ ] Keyboard shortcut palette (`Ctrl+K`)
- [ ] Custom domain purchase + Search Console sitemap submission (`NEXT_PUBLIC_SITE_URL`)

## Section 3: Sprint-Wise Feature Tracker

### Sprints 1 to 5 - Original Prototype Baseline `[x]`
- [x] Next.js 16 App Router scaffold, MongoDB connectors, Zustand store, TipTap editor, initial `/floating` popup, `/api/notes`, `/api/register`, exporter, and PWA manifest.

### Sprint 6 - Keyword Workspaces, Auth Deduplication & Cloud Sync Engine `[x]`
- [x] Built `/api/keyword/session`, `/api/keyword/notes`, `keyword.ts`, `keyword-server.ts`, `note-mapper.ts`, `workspaceActions.ts`, and `WorkspaceCoordinator.tsx`.
- [x] Consolidated `src/lib/auth.ts` and hardened `PUT /api/notes` and `/api/register`.

### Sprint 7 - Always-On-Top Document PiP, Popup & Mobile Floating Engine `[x]`
- [x] Built Document PiP `createPortal` (`FloatingPiPContent.tsx`), `BroadcastChannel` sync, fixed `/floating`, and mobile `FloatingMiniPad.tsx`.

### Sprint 8 - Full Responsive UI/UX Redesign & Export Fixes `[x]`
- [x] Redesigned `globals.css`, `Sidebar.tsx`, `Editor.tsx`, and `WorkspaceModal.tsx`, and fixed HTML entity decoding & newline handling in `exporter.ts`.

### Sprint 9 - Automated Tests, Auth Secret Guard & Docs Sync `[x]`
- [x] Added `.env.example`, `core.test.ts`, and `resolveAuthSecret()` fallback in `src/lib/auth.ts`.

### Sprint 10 - Slim Floating Sync, Seamless IP Guest Notes, Image Paste, Markdown & LaTeX `[x]`
- [x] Built `/api/temp/notes` and `src/lib/temp-server.ts` integrated silently into default guest mode, plus `imageHelper.ts`, `markdownHelper.ts`, `mathExtension.tsx`, and live 0ms sync.

### Sprint 12 - Sidebar Grouping, Drag-Drop Sorting & Monochromatic Redesign `[x]`
- [x] Replaced sidebar/editor per-note pinning with collapsible Edge-style **Note Groups** (named colored capsule pills, click-to-name/recolor popover, right-click "Add to new group", inline Editor `+ New group...`, delete-to-ungroup) and **Drag-and-Drop Reordering** both inside groups, across groups, and within Ungrouped (`group`, `sortOrder`, and `groupColors` persisted across `useNoteStore`, `workspaceActions`, and note APIs).
- [x] Retained Always-on-Top **Pin / Unpin** toggle inside floating windows (`FloatingPiPContent.tsx`, `/floating/page.tsx`, `FloatingDock.tsx`) and unified the login/quick-access modal (`WorkspaceModal.tsx`) and all floating surfaces into a cohesive monochromatic theme with high-contrast segmented tabs.

### Sprint 13 - Word Formatting, Image Resize/Delete & Full WebAPK PWA Pop-up Flow `[x]`
- [x] Added Microsoft Word–style `Normal / H1–H6` heading dropdown and editable `px` Font Size combobox (`FontHeadingControls.tsx`, `@tiptap/extension-text-style`), plus custom `ResizableImage` (`25%`/`50%`/`100%`, pointer drag-resize `80..960px`, `×` remove).
- [x] Removed read-only mobile Video PiP (`canvasPiP.ts`), added genuine WebAPK PNG icons (`192x192`, `512x512`, `maskable`, `apple-touch-icon`), service worker (`public/sw.js`), shared `usePwaStatus()` (`src/lib/pwa.ts`), `MobileFloatModal.tsx`, and clutter-free mobile Pop-up Canvas mode on `/floating?noteId=...&mobile=1` (`← Notes` back nav + cloud sync flush).
### Sprint 14 - Native Android Floating Overlay APK (`SYSTEM_ALERT_WINDOW`) & Website Links `[x]`
- [x] Built the Kotlin companion Android project in `android/` (`MainActivity.kt` with `AndroidFloatBridge`, image picker, edge-to-edge insets & `SYSTEM_ALERT_WINDOW` permission flow; `FloatingOverlayService.kt` with Android 14/15 `FOREGROUND_SERVICE_SPECIAL_USE`, collapsible monochrome FIFA-score capsule pill, drag/resize WebView card, and dynamic keyboard vs. outside-touch pass-through).
- [x] Wired `launchAndroidOverlay()` into `src/lib/floating.ts` + `FloatingDock.tsx`, added note switcher (`<select>`) & `+ New Note` button on `/floating?android=1`, surfaced direct APK download links inside `MobileFloatModal.tsx`, added `.github/workflows/android-apk.yml` automated APK release builder, and updated all `IncodeBD` brand redirects to `https://incodebd.com`.
- [ ] Optional Play Store production keystore secrets (`ANDROID_KEYSTORE_PATH`) & Google Play Console `SYSTEM_ALERT_WINDOW` declaration when publishing publicly.

### Sprint 15 - FloatingNote Rebrand, White-BG Black Logo & Light Default `[x]`
- [x] Unified brand name to **`FloatingNote`** (removing `(FloatNote)` bracket variants), updated canonical URLs (`https://floatingnote.vercel.app`) across `site.ts`, Android `strings.xml` + `MainActivity.kt` + `FloatingOverlayService.kt`, `README.md`, `public/llms.txt`, and `guide/page.tsx`.
- [x] Switched default theme everywhere to **Light Mode** (`ThemeProvider.tsx`, `manifest.json`, `themes.xml`, `colors.xml`), regenerated white-background black-logo `icon.svg` + PNG assets (`192`, `512`, maskable, `apple-touch-icon`), and added dedicated notification icon `ic_notification.xml`.
- [x] Updated Sidebar quick-access card to **Quick Sign In** + direct 1-click **Sign Out / Exit** button, aligned Editor `<h1>` with `FloatingNote`, and added optional Search Console `verification` metadata hook.
- [x] Switched Android mobile Sidebar footer from PWA prompt to direct `Download APK` (`FloatingNote-Android.apk`), kept desktop `Install Desktop App` PWA prompt, and added first-launch `SYSTEM_ALERT_WINDOW` onboarding prompt in `MainActivity.kt`.

### Sprint 16 - Universal Cross-OS Mobile Safe-Area & Notch Clearance `[x]`
- [x] Web / iOS / Android Chrome PWA: Enabled `viewportFit: 'cover'` in `layout.tsx`, added `--safe-top` / `--safe-bottom` / `--safe-left` / `--safe-right` CSS variables (`env(safe-area-inset-*)`) in `globals.css`, and applied safe-area header/footer padding across `Editor.tsx`, `Sidebar.tsx`, and `/floating/page.tsx`.
- [x] Native Android (`v1.0.3`, `android/`): Rebuilt `activity_main.xml` around physical `statusBarSpacer`, `leftCutoutSpacer`, `rightCutoutSpacer`, and `navBarSpacer` views driven in `MainActivity.kt` by `getInsetsIgnoringVisibility()` + `status_bar_height` fallback + `getLocationOnScreen()` coordinate verification (handling Samsung One UI, Pixel, Xiaomi HyperOS, Split Screen, and Landscape notches), live `setThemeMode()` dark/light sync, and dynamic top drag clamp (`status_bar_height + 8dp`) in `FloatingOverlayService.kt`.

### Sprint 17 - Overlay Corner Clipping, Header Theme Toggle & Compact App Icon `[x]`
- [x] Shadowless Crisp Overlay Corners (`v1.0.4`, `layout_floating_overlay.xml`, `bg_overlay_card.xml`, `FloatingOverlayService.kt`): Removed hardware `elevation` shadows on both `expandedCard` and `capsulePill` (`elevation="0dp"`), reduced card radius from `16dp` to `10dp`, padded inner card container by `1dp` (`cardInner` `9dp` outline) and clipped `overlayWebView` bottom corners (`clipToOutline`) so transparent `WindowManager` corners never render black triangular shadow artifacts.
- [x] Top-Bar Light/Dark Mode Toggle & Bidirectional Sync (`FloatingOverlayService.kt`, `MainActivity.kt`, `ThemeProvider.tsx`, `/floating/page.tsx`, `FloatingPiPContent.tsx`, `Sidebar.tsx`, `floating.ts`): Added a monochrome Sun/Moon theme toggle directly beside `Type` across the Android floating overlay header, desktop Document PiP header, and `/floating` header, synchronized live across native Android `SharedPreferences`, WebViews (`floatnote-theme-sync`), `next-themes`, and `BroadcastChannel` (`'theme-changed'`).
- [x] Balanced Android Launcher Icon (`ic_launcher_foreground.xml`): Scaled down the two-square overlapping badge centered at `(54, 54)` (`~48%` of visible `72dp` adaptive safe zone) to sit cleanly beside standard Android launcher icons.
- [x] Desktop PWA Window Dragging & Titlebar Clearance (`globals.css`, `Editor.tsx`, `Sidebar.tsx`): Added `-webkit-app-region: drag` / `app-region: drag` (`.pwa-drag-region`) and `.pwa-no-drag` interactive exclusions across the desktop empty-state top bar, active editor `<header>`, and sidebar top bar using `env(titlebar-area-height, 0px)` (`--wco-top`) and `env(titlebar-area-x, 0px)` so installed Chrome/Edge Window Controls Overlay desktop apps can be dragged seamlessly without overlapping window caption buttons.
