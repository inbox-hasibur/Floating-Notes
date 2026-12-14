'use client';

import { useEffect, useState } from 'react';
import { pruneExpiredTempNotes } from '@/lib/workspaceActions';
import { Clock } from 'lucide-react';

interface TempCountdownProps {
  expiresAt?: number | null;
  compact?: boolean;
}

function formatMs(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function TempCountdown({ expiresAt, compact = false }: TempCountdownProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!expiresAt) return;
    const timer = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= expiresAt) {
        pruneExpiredTempNotes();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [expiresAt]);

  if (!expiresAt) return null;

  const remaining = Math.max(0, expiresAt - now);
  const urgent = remaining <= 60_000;

  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold shrink-0"
      style={{
        background: urgent
          ? 'color-mix(in srgb, var(--danger) 14%, transparent)'
          : 'color-mix(in srgb, var(--warn) 14%, transparent)',
        color: urgent ? 'var(--danger)' : 'var(--warn)',
      }}
      title="Temporary note auto-deletes when timer reaches 00:00"
    >
      <Clock size={10} />
      {compact ? formatMs(remaining) : `Expires ${formatMs(remaining)}`}
    </span>
  );
}
