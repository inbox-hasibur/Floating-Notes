'use client';

import type { Editor } from '@tiptap/react';
import {
  Bold,
  Italic,
  Underline,
  Heading1,
  Heading2,
  List,
  ListOrdered,
  Quote,
  Code,
  ImagePlus,
  Sigma,
  Undo2,
  Redo2,
} from 'lucide-react';

interface FloatingToolbarProps {
  editor: Editor | null;
  onInsertImage?: () => void;
  onInsertMath?: () => void;
}

export default function FloatingToolbar({
  editor,
  onInsertImage,
  onInsertMath,
}: FloatingToolbarProps) {
  if (!editor) return null;

  const items = [
    { active: editor.isActive('bold'), fn: () => editor.chain().focus().toggleBold().run(), icon: <Bold size={12.5} />, label: 'Bold' },
    { active: editor.isActive('italic'), fn: () => editor.chain().focus().toggleItalic().run(), icon: <Italic size={12.5} />, label: 'Italic' },
    { active: editor.isActive('underline'), fn: () => editor.chain().focus().toggleUnderline().run(), icon: <Underline size={12.5} />, label: 'Underline' },
    { active: editor.isActive('heading', { level: 1 }), fn: () => editor.chain().focus().toggleHeading({ level: 1 }).run(), icon: <Heading1 size={12.5} />, label: 'H1' },
    { active: editor.isActive('heading', { level: 2 }), fn: () => editor.chain().focus().toggleHeading({ level: 2 }).run(), icon: <Heading2 size={12.5} />, label: 'H2' },
    { active: editor.isActive('bulletList'), fn: () => editor.chain().focus().toggleBulletList().run(), icon: <List size={12.5} />, label: 'Bullets' },
    { active: editor.isActive('orderedList'), fn: () => editor.chain().focus().toggleOrderedList().run(), icon: <ListOrdered size={12.5} />, label: 'Numbers' },
    { active: editor.isActive('blockquote'), fn: () => editor.chain().focus().toggleBlockquote().run(), icon: <Quote size={12.5} />, label: 'Quote' },
    { active: editor.isActive('codeBlock'), fn: () => editor.chain().focus().toggleCodeBlock().run(), icon: <Code size={12.5} />, label: 'Code' },
    ...(onInsertImage ? [{ active: false, fn: onInsertImage, icon: <ImagePlus size={12.5} />, label: 'Insert Image' }] : []),
    ...(onInsertMath ? [{ active: false, fn: onInsertMath, icon: <Sigma size={12.5} />, label: 'Insert LaTeX' }] : []),
    { active: false, fn: () => editor.chain().focus().undo().run(), icon: <Undo2 size={12.5} />, label: 'Undo' },
    { active: false, fn: () => editor.chain().focus().redo().run(), icon: <Redo2 size={12.5} />, label: 'Redo' },
  ];

  return (
    <div
      className="flex items-center gap-0.5 px-2 py-1 border-b overflow-x-auto no-scrollbar shrink-0"
      style={{ background: 'var(--toolbar-bg)', borderColor: 'var(--border)' }}
    >
      {items.map((item) => (
        <button
          key={item.label}
          type="button"
          onClick={item.fn}
          title={item.label}
          aria-label={item.label}
          className="p-1.5 rounded-md transition-colors cursor-pointer shrink-0"
          style={{
            background: item.active ? 'var(--accent)' : 'transparent',
            color: item.active ? '#ffffff' : 'var(--toolbar-btn)',
          }}
        >
          {item.icon}
        </button>
      ))}
    </div>
  );
}
