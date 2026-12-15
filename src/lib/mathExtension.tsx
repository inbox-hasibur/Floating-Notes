'use client';

import { useState, useRef, useEffect } from 'react';
import { Node, mergeAttributes, InputRule } from '@tiptap/core';
import { NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from '@tiptap/react';
import katex from 'katex';

function renderKatexHtml(latex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(latex || '\\text{empty}', {
      displayMode,
      throwOnError: false,
      strict: false,
    });
  } catch {
    return latex;
  }
}

function InlineMathNodeView({ node, updateAttributes, deleteNode }: NodeViewProps) {
  const latex = String(node.attrs.latex || '');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(latex);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const commit = () => {
    const trimmed = draft.trim();
    if (!trimmed) {
      deleteNode();
    } else {
      updateAttributes({ latex: trimmed });
    }
    setEditing(false);
  };

  if (editing) {
    return (
      <NodeViewWrapper as="span" className="inline-flex items-center gap-1 mx-0.5">
        <input
          ref={inputRef}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commit();
            } else if (e.key === 'Escape') {
              setDraft(latex);
              setEditing(false);
            }
          }}
          placeholder="LaTeX e.g. E=mc^2"
          className="px-1.5 py-0.5 text-xs font-mono rounded outline-none min-w-[110px]"
          style={{
            background: 'var(--bg-alt)',
            color: 'var(--text)',
            border: '1px solid var(--border-strong)',
          }}
        />
      </NodeViewWrapper>
    );
  }

  return (
    <NodeViewWrapper
      as="span"
      onClick={() => {
        setDraft(latex);
        setEditing(true);
      }}
      className="inline-flex items-center px-1 py-0.5 mx-0.5 rounded cursor-pointer transition-colors hover:opacity-85"
      style={{ background: 'var(--bg-alt)', border: '1px solid var(--border)' }}
      title="Click to edit LaTeX formula"
    >
      <span
        dangerouslySetInnerHTML={{ __html: renderKatexHtml(latex, false) }}
      />
    </NodeViewWrapper>
  );
}

function BlockMathNodeView({ node, updateAttributes, deleteNode }: NodeViewProps) {
  const latex = String(node.attrs.latex || '');
  const [editing, setEditing] = useState(!latex);
  const [draft, setDraft] = useState(latex);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (editing && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [editing]);

  const commit = () => {
    const trimmed = draft.trim();
    if (!trimmed) {
      deleteNode();
    } else {
      updateAttributes({ latex: trimmed });
    }
    setEditing(false);
  };

  if (editing) {
    return (
      <NodeViewWrapper
        as="div"
        className="my-2 p-2.5 rounded-xl"
        style={{
          background: 'var(--bg-alt)',
          border: '1px solid var(--border-strong)',
        }}
      >
        <div className="flex items-center justify-between text-[10px] mb-1" style={{ color: 'var(--text-muted)' }}>
          <span>LaTeX Equation Block (Ctrl+Enter or blur to render)</span>
          <button
            type="button"
            onClick={commit}
            className="px-2 py-0.5 rounded font-medium cursor-pointer"
            style={{ background: 'var(--text)', color: 'var(--bg)' }}
          >
            Render
          </button>
        </div>
        <textarea
          ref={textareaRef}
          rows={2}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
              e.preventDefault();
              commit();
            } else if (e.key === 'Escape') {
              if (!latex) {
                deleteNode();
              } else {
                setDraft(latex);
                setEditing(false);
              }
            }
          }}
          placeholder="\int_0^1 x^2\,dx = \frac{1}{3}"
          className="w-full bg-transparent text-xs font-mono outline-none resize-y"
          style={{ color: 'var(--text)' }}
        />
      </NodeViewWrapper>
    );
  }

  return (
    <NodeViewWrapper
      as="div"
      onClick={() => {
        setDraft(latex);
        setEditing(true);
      }}
      className="my-2 px-3 py-2.5 rounded-xl overflow-x-auto text-center cursor-pointer transition-colors"
      style={{
        background: 'var(--bg-alt)',
        border: '1px solid var(--border)',
      }}
      title="Click to edit LaTeX equation"
    >
      <div dangerouslySetInnerHTML={{ __html: renderKatexHtml(latex, true) }} />
    </NodeViewWrapper>
  );
}

export const InlineMath = Node.create({
  name: 'inlineMath',
  group: 'inline',
  inline: true,
  atom: true,

  addAttributes() {
    return {
      latex: {
        default: '',
        parseHTML: (el) => el.getAttribute('data-latex') || el.textContent || '',
        renderHTML: (attrs) => ({ 'data-latex': attrs.latex }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'span[data-math="inline"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'span',
      mergeAttributes(HTMLAttributes, { 'data-math': 'inline' }),
      HTMLAttributes['data-latex'] || '',
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(InlineMathNodeView);
  },

  addInputRules() {
    return [
      new InputRule({
        find: /(?:^|[^$])\$([^$\n]+)\$$/,
        handler: ({ state, range, match }) => {
          const latex = match[1]?.trim();
          if (!latex) return;
          const prefixLen = match[0].startsWith('$') ? 0 : 1;
          const from = range.from + prefixLen;
          const to = range.to;
          state.tr.replaceWith(from, to, this.type.create({ latex }));
        },
      }),
    ];
  },
});

export const BlockMath = Node.create({
  name: 'blockMath',
  group: 'block',
  atom: true,

  addAttributes() {
    return {
      latex: {
        default: '',
        parseHTML: (el) => el.getAttribute('data-latex') || el.textContent || '',
        renderHTML: (attrs) => ({ 'data-latex': attrs.latex }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-math="block"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, { 'data-math': 'block' }),
      HTMLAttributes['data-latex'] || '',
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(BlockMathNodeView);
  },

  addInputRules() {
    return [
      new InputRule({
        find: /\$\$([^$]+)\$\$$/,
        handler: ({ state, range, match }) => {
          const latex = match[1]?.trim();
          if (!latex) return;
          state.tr.replaceWith(range.from, range.to, this.type.create({ latex }));
        },
      }),
    ];
  },
});
