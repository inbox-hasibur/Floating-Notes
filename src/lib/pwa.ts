'use client';

import { useEffect, useSyncExternalStore } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export type MobilePlatformHint = 'android' | 'samsung' | 'ios' | 'desktop';

export interface PwaStatusSnapshot {
  canInstall: boolean;
  isStandalone: boolean;
  platformHint: MobilePlatformHint;
}

const SERVER_SNAPSHOT: PwaStatusSnapshot = {
  canInstall: false,
  isStandalone: false,
  platformHint: 'desktop',
};

let initialized = false;
let deferredPrompt: BeforeInstallPromptEvent | null = null;
let cachedSnapshot: PwaStatusSnapshot = SERVER_SNAPSHOT;
const listeners = new Set<() => void>();

function detectPlatformHint(): MobilePlatformHint {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  if (/SamsungBrowser/i.test(ua)) return 'samsung';
  if (/Android/i.test(ua)) return 'android';
  return 'desktop';
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    nav.standalone === true
  );
}

function refreshSnapshot(): void {
  if (typeof window === 'undefined') return;
  const nextStandalone = detectStandalone();
  const nextPlatform = detectPlatformHint();
  const nextCanInstall = Boolean(deferredPrompt) && !nextStandalone;

  if (
    cachedSnapshot.canInstall !== nextCanInstall ||
    cachedSnapshot.isStandalone !== nextStandalone ||
    cachedSnapshot.platformHint !== nextPlatform
  ) {
    cachedSnapshot = {
      canInstall: nextCanInstall,
      isStandalone: nextStandalone,
      platformHint: nextPlatform,
    };
    listeners.forEach((fn) => fn());
  }
}

function ensurePwaListeners(): void {
  if (typeof window === 'undefined' || initialized) return;
  initialized = true;

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
  }

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    refreshSnapshot();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    refreshSnapshot();
  });

  const mq = window.matchMedia('(display-mode: standalone)');
  if (typeof mq.addEventListener === 'function') {
    mq.addEventListener('change', refreshSnapshot);
  }

  refreshSnapshot();
}

function subscribe(listener: () => void): () => void {
  ensurePwaListeners();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): PwaStatusSnapshot {
  if (typeof window === 'undefined') return SERVER_SNAPSHOT;
  return cachedSnapshot;
}

/**
 * Prompts the browser's native PWA WebAPK installer when available.
 */
export async function promptPwaInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  if (!deferredPrompt) return 'unavailable';
  const promptEvent = deferredPrompt;
  deferredPrompt = null;
  refreshSnapshot();

  try {
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    refreshSnapshot();
    return outcome;
  } catch {
    refreshSnapshot();
    return 'dismissed';
  }
}

/**
 * Reactive hook exposing global PWA installability, standalone display mode, and platform hints.
 */
export function usePwaStatus(): PwaStatusSnapshot {
  useEffect(() => {
    ensurePwaListeners();
  }, []);

  return useSyncExternalStore(subscribe, getSnapshot, () => SERVER_SNAPSHOT);
}
