'use client';

import { useState } from 'react';
import type { Editor } from '@tiptap/react';
import { FONT_SIZE_PRESETS, HEADING_LEVELS } from '@/lib/editorExtensions';

interface FontHeadingControlsProps {
  editor: Editor;
  compact?: boolean;
}

/**
 * Shared Microsoft Word-style Heading (Normal + H1-H6) dropdown
 * and editable Font Size combobox + preset selector.
 */
export default function FontHeadingControls({
  editor,
  compact = false,
}: FontHeadingControlsProps) {
  const [editingSize, setEditingSize] = useState(false);
  const [sizeDraft, setSizeDraft] = useState('');

  const activeHeading = HEADING_LEVELS.find((lvl) => editor.isActive('heading', { level: lvl })) ?? 0;
  const rawFontSize = (editor.getAttributes('textStyle')?.fontSize as string | undefined) || '';
  const activePx = rawFontSize ? rawFontSize.replace(/px$/i, '') : '';

  const commitSize = (raw: string) => {
    const cleaned = raw.trim().replace(/px$/i, '');
    if (!cleaned) {
      editor.chain().focus().unsetFontSize().run();
      return;
    }
    const num = Number(cleaned);
    if (Number.isFinite(num) && num > 0) {
      const clamped = Math.max(8, Math.min(96, Math.round(num)));
      editor.chain().focus().setFontSize(`${clamped}px`).run();
    }
  };

  const pillHeight = compact ? 'h-6' : 'h-7';
  const textSize = compact ? 'text-[10.5px]' : 'text-[11px]';

  return (
    <div className="inline-flex items-center gap-1 shrink-0">
      <select
        aria-label="Heading level"
        title="Text style (Paragraph or Heading H1-H6)"
        value={activeHeading}
        onChange={(e) => {
          const level = Number(e.target.value);
          if (level === 0) {
            editor.chain().focus().setParagraph().run();
          } else {
            editor
              .chain()
              .focus()
              .setHeading({ level: level as 1 | 2 | 3 | 4 | 5 | 6 })
              .run();
          }
        }}
        className={`${pillHeight} ${textSize} font-medium px-1.5 rounded-md outline-none cursor-pointer transition-colors`}
        style={{
          background: activeHeading > 0 ? 'var(--text)' : 'var(--bg-card)',
          color: activeHeading > 0 ? 'var(--bg)' : 'var(--text)',
          border: '1px solid var(--border-strong)',
        }}
      >
        <option value={0} style={{ background: 'var(--bg-card)', color: 'var(--text)' }}>
          Normal
        </option>
        {HEADING_LEVELS.map((lvl) => (
          <option
            key={lvl}
            value={lvl}
            style={{ background: 'var(--bg-card)', color: 'var(--text)' }}
          >
            H{lvl}
          </option>
        ))}
      </select>

      <div
        className={`inline-flex items-center ${pillHeight} rounded-md overflow-hidden`}
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-strong)',
        }}
        title="Font size (type a pixel size or choose preset)"
      >
        <input
          type="text"
          inputMode="numeric"
          aria-label="Font size in pixels"
          value={editingSize ? sizeDraft : activePx}
          onFocus={(e) => {
            setSizeDraft(activePx);
            setEditingSize(true);
            e.target.select();
          }}
          onChange={(e) => setSizeDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commitSize(sizeDraft);
              setEditingSize(false);
            } else if (e.key === 'Escape') {
              setEditingSize(false);
            }
          }}
          onBlur={() => {
            if (editingSize) {
              commitSize(sizeDraft);
              setEditingSize(false);
            }
          }}
          placeholder="px"
          className={`${compact ? 'w-7' : 'w-8'} bg-transparent text-center ${textSize} font-medium outline-none`}
          style={{ color: 'var(--text)' }}
        />

        <span className="w-px h-3.5 shrink-0" style={{ background: 'var(--border)' }} />

        <select
          aria-label="Font size presets"
          title="Font size presets"
          value={
            FONT_SIZE_PRESETS.includes(rawFontSize as (typeof FONT_SIZE_PRESETS)[number])
              ? rawFontSize
              : ''
          }
          onChange={(e) => {
            const val = e.target.value;
            if (!val) {
              editor.chain().focus().unsetFontSize().run();
            } else {
              editor.chain().focus().setFontSize(val).run();
            }
          }}
          className={`w-4 ${pillHeight} bg-transparent ${textSize} outline-none cursor-pointer text-center`}
          style={{ color: 'var(--text-muted)' }}
        >
          <option value="" style={{ background: 'var(--bg-card)', color: 'var(--text)' }}>
            Default
          </option>
          {FONT_SIZE_PRESETS.map((size) => (
            <option
              key={size}
              value={size}
              style={{ background: 'var(--bg-card)', color: 'var(--text)' }}
            >
              {size.replace('px', '')}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
