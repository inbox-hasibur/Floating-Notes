'use client';

import { useState, useRef, useEffect } from 'react';
import ImageExtension from '@tiptap/extension-image';
import { NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from '@tiptap/react';
import { X } from 'lucide-react';

const PRESET_WIDTHS = ['25%', '50%', '100%'] as const;

function ResizableImageView({ node, updateAttributes, deleteNode, selected }: NodeViewProps) {
  const src = String(node.attrs.src || '');
  const alt = typeof node.attrs.alt === 'string' ? node.attrs.alt : '';
  const title = typeof node.attrs.title === 'string' ? node.attrs.title : undefined;
  const storedWidth = node.attrs.width ? String(node.attrs.width) : null;

  const [liveWidth, setLiveWidth] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const dragRef = useRef<{ active: boolean; startX: number; origW: number; latestW: number }>({
    active: false,
    startX: 0,
    origW: 0,
    latestW: 0,
  });

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (!dragRef.current.active) return;
      const dx = e.clientX - dragRef.current.startX;
      const next = Math.max(80, Math.min(960, Math.round(dragRef.current.origW + dx)));
      dragRef.current.latestW = next;
      setLiveWidth(`${next}px`);
    };

    const onPointerUp = () => {
      if (!dragRef.current.active) return;
      dragRef.current.active = false;
      const finalWidth = dragRef.current.latestW;
      setLiveWidth(null);
      if (finalWidth >= 80) {
        updateAttributes({ width: `${finalWidth}px` });
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [updateAttributes]);

  const appliedWidth = liveWidth || storedWidth || 'auto';

  return (
    <NodeViewWrapper
      className="relative inline-block max-w-full my-2.5 group/img select-none align-top"
      style={{ width: appliedWidth }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        title={title}
        draggable={false}
        className="block w-full h-auto rounded-xl border transition-colors"
        style={{
          borderColor: selected ? 'var(--text)' : 'var(--border)',
        }}
      />

      {/* Quick Resize Presets & Remove (x) Controls */}
      <div
        className={`absolute top-2 right-2 flex items-center gap-1 p-1 rounded-lg shadow-md transition-opacity ${
          selected ? 'opacity-100' : 'opacity-0 group-hover/img:opacity-100'
        }`}
        style={{
          background: 'color-mix(in srgb, var(--bg-card) 92%, transparent)',
          border: '1px solid var(--border-strong)',
          backdropFilter: 'blur(6px)',
        }}
        contentEditable={false}
      >
        {PRESET_WIDTHS.map((preset) => {
          const active = storedWidth === preset;
          return (
            <button
              key={preset}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                updateAttributes({ width: preset });
              }}
              className="px-1.5 py-0.5 rounded text-[10px] font-semibold cursor-pointer transition-colors"
              style={{
                background: active ? 'var(--text)' : 'transparent',
                color: active ? 'var(--bg)' : 'var(--text-muted)',
              }}
              title={`Set width to ${preset}`}
            >
              {preset}
            </button>
          );
        })}

        <span className="w-px h-3 mx-0.5" style={{ background: 'var(--border-strong)' }} />

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            deleteNode();
          }}
          className="p-0.5 rounded cursor-pointer hover:opacity-80"
          style={{ color: 'var(--text)' }}
          title="Remove image"
          aria-label="Remove image"
        >
          <X size={12} />
        </button>
      </div>

      {/* Drag-to-resize Corner Grip */}
      <div
        role="slider"
        tabIndex={0}
        aria-label="Resize image"
        aria-valuemin={80}
        aria-valuemax={960}
        aria-valuenow={Number.parseInt(appliedWidth, 10) || 240}
        aria-valuetext={appliedWidth}
        onPointerDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          const rect = imgRef.current?.getBoundingClientRect();
          const origW = rect?.width || 240;
          dragRef.current = {
            active: true,
            startX: e.clientX,
            origW,
            latestW: Math.round(origW),
          };
        }}
        className={`absolute bottom-2 right-2 w-4 h-4 rounded-sm cursor-nwse-resize touch-none transition-opacity flex items-center justify-center ${
          selected ? 'opacity-100' : 'opacity-0 group-hover/img:opacity-100'
        }`}
        style={{
          background: 'var(--text)',
          border: '1px solid var(--bg)',
        }}
        title="Drag to resize image"
      />
    </NodeViewWrapper>
  );
}

export const ResizableImage = ImageExtension.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        parseHTML: (element) => element.getAttribute('width') || element.style.width || null,
        renderHTML: (attributes) => {
          if (!attributes.width) return {};
          const val =
            typeof attributes.width === 'number' ? `${attributes.width}px` : String(attributes.width);
          return { width: val, style: `width: ${val}` };
        },
      },
    };
  },

  addNodeView() {
    return ReactNodeViewRenderer(ResizableImageView);
  },
});
