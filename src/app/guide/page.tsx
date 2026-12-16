import type { Metadata } from 'next';
import Link from 'next/link';
import {
  SITE_DEVELOPER,
  SITE_NAME,
  SITE_REPO_URL,
  SITE_SHORT_NAME,
  SITE_URL,
  SITE_WEBSITE,
} from '@/lib/site';

export const dynamic = 'force-static';

export const metadata: Metadata = {
  title: 'Online Sticky Notes & Always-on-Top Notes Guide',
  description:
    'How to use Floating Notes (FloatNote) by IncodeBD: always-on-top online sticky notes, Pin/Unpin floating windows, Edge-style groups, Markdown, LaTeX math, and Keyword sync without login.',
  alternates: {
    canonical: '/guide',
  },
  openGraph: {
    title: `Online Sticky Notes & Always-on-Top Guide | ${SITE_NAME} by ${SITE_DEVELOPER}`,
    description:
      'Complete guide to pin online sticky notes above any app, organize groups, paste screenshots, and sync notes without login.',
    url: `${SITE_URL}/guide`,
  },
};

export default function GuidePage() {
  return (
    <main
      className="min-h-screen px-4 sm:px-8 py-10 sm:py-14"
      style={{ background: 'var(--bg)', color: 'var(--text)' }}
    >
      <article className="max-w-3xl mx-auto space-y-10">
        <header className="space-y-4 border-b pb-8" style={{ borderColor: 'var(--border)' }}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-opacity hover:opacity-90"
              style={{ background: 'var(--text)', color: 'var(--bg)' }}
            >
              Open Floating Notes App
            </Link>
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Developed by{' '}
              <a
                href={SITE_WEBSITE}
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-medium"
                style={{ color: 'var(--text)' }}
              >
                {SITE_DEVELOPER}
              </a>
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Floating Notes ({SITE_SHORT_NAME}) — Online Sticky Notes &amp; Always-on-Top Notes App
          </h1>
          <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            <strong>{SITE_NAME}</strong>, developed by <strong>{SITE_DEVELOPER}</strong>, is a free
            web-based sticky notes and quick notes application built for people who need their
            notes visible side-by-side over other windows without browser tab clutter or forced
            account logins.
          </p>
        </header>

        <section className="space-y-3">
          <h2 className="text-xl font-bold tracking-tight">
            Why Choose Floating Notes Over Traditional Sticky Notes or Google Keep?
          </h2>
          <div
            className="overflow-x-auto rounded-xl border"
            style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}
          >
            <table className="w-full text-left text-xs sm:text-sm">
              <thead style={{ background: 'var(--bg-alt)', borderBottom: '1px solid var(--border)' }}>
                <tr>
                  <th className="p-3 font-semibold">Feature</th>
                  <th className="p-3 font-semibold">Floating Notes ({SITE_SHORT_NAME})</th>
                  <th className="p-3 font-semibold">Google Keep</th>
                  <th className="p-3 font-semibold">Desktop Sticky Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border)' }}>
                <tr>
                  <td className="p-3 font-medium">Float Above Other Apps</td>
                  <td className="p-3">Yes (Desktop Document PiP, Multi-Window &amp; Mobile PWA Pop-up View)</td>
                  <td className="p-3" style={{ color: 'var(--text-muted)' }}>Stuck in browser tab</td>
                  <td className="p-3" style={{ color: 'var(--text-muted)' }}>Windows only</td>
                </tr>
                <tr>
                  <td className="p-3 font-medium">Zero-Login Instant Notes</td>
                  <td className="p-3">Yes (Guest + reload-safe IP backup)</td>
                  <td className="p-3" style={{ color: 'var(--text-muted)' }}>Google login required</td>
                  <td className="p-3" style={{ color: 'var(--text-muted)' }}>No browser sync</td>
                </tr>
                <tr>
                  <td className="p-3 font-medium">Cross-Device Without Password</td>
                  <td className="p-3">Yes (Keyword Quick Access)</td>
                  <td className="p-3" style={{ color: 'var(--text-muted)' }}>No</td>
                  <td className="p-3" style={{ color: 'var(--text-muted)' }}>Requires Microsoft account</td>
                </tr>
                <tr>
                  <td className="p-3 font-medium">Markdown, LaTeX &amp; Image Paste</td>
                  <td className="p-3">Built-in WYSIWYG + Raw MD + KaTeX + Ctrl+V</td>
                  <td className="p-3" style={{ color: 'var(--text-muted)' }}>Plain text only</td>
                  <td className="p-3" style={{ color: 'var(--text-muted)' }}>Basic formatting</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight">
            Core Capabilities for Fast Daily Notes &amp; Sticky Notes
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div
              className="p-4 rounded-xl space-y-1.5"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
            >
              <h3 className="text-sm font-semibold">1. Always-on-Top Pin &amp; Unpin Floating Mode</h3>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Click Float in desktop Chrome or Edge to launch a clean single-layer Document
                Picture-in-Picture window above every app, switch between Always-on-Top and normal
                windows with the Pin toggle, or open 2+ notes simultaneously.
              </p>
            </div>
            <div
              className="p-4 rounded-xl space-y-1.5"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
            >
              <h3 className="text-sm font-semibold">2. Edge-Style Groups &amp; Drag-and-Drop Sorting</h3>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Organize notes with colored capsule pills, name groups on the fly via right-click or
                inline editor selector, and drag notes into custom order within groups or
                ungrouped lists.
              </p>
            </div>
            <div
              className="p-4 rounded-xl space-y-1.5"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
            >
              <h3 className="text-sm font-semibold">3. Guest, Keyword, Email &amp; Google Sync</h3>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Start typing immediately with zero sign-up, open everyday cross-device notes by typing
                a memorable Keyword, or use Email or Google sign-in for private MongoDB sync.
              </p>
            </div>
            <div
              className="p-4 rounded-xl space-y-1.5"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
            >
              <h3 className="text-sm font-semibold">4. Word-Style Formatting, Resizable Images &amp; LaTeX</h3>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Format headings (H1&ndash;H6) and custom pixel font sizes, drag to resize or delete
                pasted images, import Markdown source, render KaTeX equations, and export cleanly.
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight">Frequently Asked Questions (FAQ)</h2>
          <dl className="space-y-4">
            <div
              className="p-4 rounded-xl space-y-1"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
            >
              <dt className="text-sm font-semibold">
                How does Floating Notes stay on top without installing software?
              </dt>
              <dd className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                On desktop Chrome and Edge, FloatNote uses the browser Document Picture-in-Picture
                API to detach your note into a resizable, editable always-on-top window. On mobile
                phones, tap Float to install FloatNote as a standalone PWA (with zero URL bar) and
                open the Clean Pop-up Canvas inside Android Pop-up View or Split Screen above any
                app, or use the quick In-App Scratchpad inside the editor.
              </dd>
            </div>
            <div
              className="p-4 rounded-xl space-y-1"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
            >
              <dt className="text-sm font-semibold">
                What happens to guest sticky notes if I reload the page?
              </dt>
              <dd className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Guest notes are saved immediately in browser localStorage and backed up silently by
                IP for 6 minutes so accidental tab reloads never wipe active notes.
              </dd>
            </div>
            <div
              className="p-4 rounded-xl space-y-1"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
            >
              <dt className="text-sm font-semibold">Who built Floating Notes?</dt>
              <dd className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Floating Notes ({SITE_SHORT_NAME}) is developed and maintained by{' '}
                <strong>{SITE_DEVELOPER}</strong>. Explore the open-source code at{' '}
                <a
                  href={SITE_REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                  style={{ color: 'var(--text)' }}
                >
                  github.com/inbox-hasibur/Floating-Notes
                </a>
                .
              </dd>
            </div>
          </dl>
        </section>

        <footer
          className="pt-6 border-t flex flex-wrap items-center justify-between gap-3 text-xs"
          style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
        >
          <span>
            {SITE_NAME} ({SITE_SHORT_NAME}) &mdash; Developed by{' '}
            <a
              href={SITE_WEBSITE}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold hover:underline"
              style={{ color: 'var(--text)' }}
            >
              {SITE_DEVELOPER}
            </a>
          </span>
          <Link href="/" className="underline font-medium" style={{ color: 'var(--text)' }}>
            Launch Floating Notes &rarr;
          </Link>
        </footer>
      </article>
    </main>
  );
}
