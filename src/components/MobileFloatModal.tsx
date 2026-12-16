'use client';

import { useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { promptPwaInstall, usePwaStatus } from '@/lib/pwa';
import { SITE_APK_DOWNLOAD_URL, SITE_RELEASES_URL } from '@/lib/site';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Layers,
  Smartphone,
  X,
} from 'lucide-react';

interface MobileFloatModalProps {
  open: boolean;
  noteId: string;
  onClose: () => void;
  onOpenInAppPad: () => void;
}

export default function MobileFloatModal({
  open,
  noteId,
  onClose,
  onOpenInAppPad,
}: MobileFloatModalProps) {
  const router = useRouter();
  const { canInstall, isStandalone, platformHint } = usePwaStatus();
  const mounted = useSyncExternalStore(
    () => () => { },
    () => true,
    () => false
  );

  if (!open || !mounted) return null;

  const manualInstallText =
    platformHint === 'ios'
      ? 'In Safari: tap Share (↑) → "Add to Home Screen"'
      : platformHint === 'samsung'
        ? 'In Samsung Internet: tap Menu (≡) → "Add page to" → "Home screen"'
        : 'In Chrome: tap Menu (⋮) → "Install app" or "Add to home screen"';

  const handleOpenPopupCanvas = () => {
    onClose();
    router.push(`/floating?noteId=${encodeURIComponent(noteId)}&mobile=1`);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl shadow-2xl"
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-strong)',
          color: 'var(--text)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between px-4 py-3 border-b"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Smartphone size={16} />
            <h2 className="text-sm font-bold truncate">Float Over Apps (Mobile)</h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium"
              style={{
                background: 'var(--bg-alt)',
                color: isStandalone ? 'var(--success)' : 'var(--text-muted)',
                border: '1px solid var(--border)',
              }}
            >
              {isStandalone && <CheckCircle2 size={10} />}
              {isStandalone ? 'Installed PWA' : 'Browser Tab'}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
              aria-label="Close mobile float options"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="p-4 space-y-3.5 text-xs leading-relaxed">
          {platformHint !== 'ios' && (
            <div
              className="p-3 rounded-xl space-y-2"
              style={{
                background: 'var(--bg-alt)',
                border: '1px solid var(--border-strong)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold" style={{ color: 'var(--text)' }}>
                  Android Floating App (.apk) — Recommended
                </span>
                <span
                  className="px-1.5 py-0.5 rounded text-[10px] font-semibold"
                  style={{ background: 'var(--text)', color: 'var(--bg)' }}
                >
                  Over Any App
                </span>
              </div>
              <p className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                Download &amp; tap <strong style={{ color: 'var(--text)' }}>Open &rarr; Install</strong>,
                then allow &ldquo;Display over other apps&rdquo; once to float &amp; type above
                any app in 1 tap.
              </p>
              <div className="flex items-center gap-2 pt-0.5">
                <a
                  href={SITE_APK_DOWNLOAD_URL}
                  download="FloatingNote-Android.apk"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-opacity hover:opacity-90"
                  style={{ background: 'var(--text)', color: 'var(--bg)' }}
                >
                  <Download size={14} />
                  Download Android APK
                </a>
                <a
                  href={SITE_RELEASES_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1 px-2.5 py-2.5 rounded-xl text-[11px] font-medium"
                  style={{
                    background: 'var(--bg-card)',
                    color: 'var(--text)',
                    border: '1px solid var(--border-strong)',
                  }}
                >
                  Releases
                </a>
              </div>
            </div>
          )}

          <div
            className="p-3 rounded-xl space-y-1.5"
            style={{
              background: 'var(--bg-alt)',
              border: '1px solid var(--border)',
              color: 'var(--text-muted)',
            }}
          >
            <p className="font-semibold" style={{ color: 'var(--text)' }}>
              Or use Browser PWA Pop-up View (No APK)
            </p>
            <p>
              Chrome &amp; Safari block web pages from auto-floating outside the browser. To float
              without the APK, install the PWA and trigger your phone&apos;s{' '}
              <strong style={{ color: 'var(--text)' }}>Pop-up View</strong>:
            </p>
          </div>

          {!isStandalone && (
            <div
              className="p-3 rounded-xl space-y-2"
              style={{ border: '1px solid var(--border-strong)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold" style={{ color: 'var(--text)' }}>
                  1. Install FloatingNote App (No URL Bar)
                </span>
              </div>
              {canInstall ? (
                <button
                  type="button"
                  onClick={() => void promptPwaInstall()}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
                  style={{ background: 'var(--text)', color: 'var(--bg)' }}
                >
                  <Download size={14} />
                  Install FloatingNote App (PWA)
                </button>
              ) : (
                <p className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                  {manualInstallText}
                </p>
              )}
            </div>
          )}

          <div
            className="p-3 rounded-xl space-y-2"
            style={{
              background: isStandalone ? 'var(--bg-alt)' : 'transparent',
              border: '1px solid var(--border)',
            }}
          >
            <p className="font-semibold" style={{ color: 'var(--text)' }}>
              {isStandalone
                ? 'How to float this note over other apps'
                : '2. Float via Phone Pop-up View'}
            </p>
            <ol
              className="list-decimal pl-4 space-y-1 text-[11.5px]"
              style={{ color: 'var(--text-muted)' }}
            >
              <li>
                Tap <strong style={{ color: 'var(--text)' }}>Clean Pop-up Canvas</strong> below to
                switch to a clutter-free editor.
              </li>
              <li>
                Open phone <strong style={{ color: 'var(--text)' }}>Recents (|||)</strong> &rarr;
                tap the <strong style={{ color: 'var(--text)' }}>FloatingNote</strong> icon at top
                &rarr; choose <strong style={{ color: 'var(--text)' }}>Open in pop-up view</strong>{' '}
                (or Split screen).
              </li>
            </ol>

            <button
              type="button"
              onClick={handleOpenPopupCanvas}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold cursor-pointer mt-1"
              style={
                isStandalone || !canInstall
                  ? { background: 'var(--text)', color: 'var(--bg)' }
                  : {
                    background: 'var(--bg-alt)',
                    color: 'var(--text)',
                    border: '1px solid var(--border-strong)',
                  }
              }
            >
              <ExternalLink size={14} />
              Open Clean Pop-up Canvas
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenInAppPad();
            }}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-left cursor-pointer"
            style={{
              background: 'var(--bg-alt)',
              border: '1px solid var(--border)',
            }}
          >
            <span className="inline-flex items-center gap-2 font-medium" style={{ color: 'var(--text)' }}>
              <Layers size={13} />
              In-App Mini Scratchpad
            </span>
            <span className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
              Stays inside tab
            </span>
          </button>

          <p className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
            Synced live with your Guest, Keyword, and Email workspaces.
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
}
