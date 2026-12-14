'use client';

import { useEffect, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { useNoteStore } from '@/store/useNoteStore';
import {
  connectAccountWorkspace,
  connectKeywordWorkspace,
} from '@/lib/workspaceActions';

/**
 * Keeps Zustand workspace state synchronized with NextAuth sessions
 * or persisted Keyword spaces on initial page load / OAuth callback.
 */
export default function WorkspaceCoordinator() {
  const { status } = useSession();
  const { workspaceMode, activeKeyword } = useNoteStore();
  const hydratedRef = useRef<string | null>(null);

  useEffect(() => {
    if (status === 'loading') return;

    if (status === 'authenticated') {
      if (hydratedRef.current === 'authenticated') return;
      hydratedRef.current = 'authenticated';
      const mergePending =
        typeof window !== 'undefined' &&
        sessionStorage.getItem('floatnote_merge_after_oauth') === '1';
      if (mergePending) {
        sessionStorage.removeItem('floatnote_merge_after_oauth');
      }
      void connectAccountWorkspace(mergePending);
      return;
    }

    if (status === 'unauthenticated') {
      if (workspaceMode === 'account') {
        // Session expired or signed out elsewhere -> reset cleanly to local scratchpad
        useNoteStore.getState().setWorkspace('local');
        useNoteStore.getState().setNotes([], null);
        useNoteStore.getState().setSyncStatus('idle');
      } else if (workspaceMode === 'keyword' && activeKeyword) {
        const key = `keyword:${activeKeyword}`;
        if (hydratedRef.current === key) return;
        hydratedRef.current = key;
        void connectKeywordWorkspace(activeKeyword, false);
      }
    }
  }, [status, workspaceMode, activeKeyword]);

  return null;
}
