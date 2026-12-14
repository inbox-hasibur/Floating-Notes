import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Underline from '@tiptap/extension-underline';
import ImageExtension from '@tiptap/extension-image';
import type { Editor } from '@tiptap/react';
import { InlineMath, BlockMath } from './mathExtension';
import { extractImageFiles, fileToCompressedDataUrl } from './imageHelper';
import { looksLikeMarkdown, markdownToHtml } from './markdownHelper';

/**
 * Shared TipTap extensions across main editor, Document PiP, popup, and mobile mini-pad.
 */
export function createNoteExtensions(placeholder: string, headingLevels: (1 | 2 | 3)[] = [1, 2, 3]) {
  return [
    StarterKit.configure({
      heading: { levels: headingLevels },
    }),
    Placeholder.configure({ placeholder }),
    Underline,
    ImageExtension.configure({
      inline: false,
      allowBase64: true,
    }),
    InlineMath,
    BlockMath,
  ];
}

/**
 * Insert pasted screenshots/images or auto-convert pasted Markdown text into rich TipTap nodes.
 */
export function handleRichPaste(editor: Editor | null, event: ClipboardEvent): boolean {
  if (!editor) return false;

  const imageFiles = extractImageFiles(event.clipboardData);
  if (imageFiles.length > 0) {
    event.preventDefault();
    void Promise.all(imageFiles.map((f) => fileToCompressedDataUrl(f))).then((urls) => {
      urls.forEach((src) => {
        editor.chain().focus().setImage({ src }).run();
      });
    });
    return true;
  }

  const htmlClip = event.clipboardData?.getData('text/html') || '';
  const plainClip = event.clipboardData?.getData('text/plain') || '';
  if (!htmlClip && plainClip && looksLikeMarkdown(plainClip)) {
    event.preventDefault();
    const converted = markdownToHtml(plainClip);
    if (converted) {
      editor.chain().focus().insertContent(converted).run();
      return true;
    }
  }

  return false;
}

/**
 * Handle dropping image files or .md/.txt files directly onto the editor canvas.
 */
export function handleRichDrop(editor: Editor | null, event: DragEvent): boolean {
  if (!editor) return false;

  const imageFiles = extractImageFiles(event.dataTransfer);
  if (imageFiles.length > 0) {
    event.preventDefault();
    void Promise.all(imageFiles.map((f) => fileToCompressedDataUrl(f))).then((urls) => {
      urls.forEach((src) => {
        editor.chain().focus().setImage({ src }).run();
      });
    });
    return true;
  }

  const files = event.dataTransfer?.files ? Array.from(event.dataTransfer.files) : [];
  const docFile = files.find(
    (f) => f.name.toLowerCase().endsWith('.md') || f.name.toLowerCase().endsWith('.txt')
  );
  if (docFile) {
    event.preventDefault();
    void docFile.text().then((raw) => {
      if (docFile.name.toLowerCase().endsWith('.md')) {
        editor.chain().focus().insertContent(markdownToHtml(raw)).run();
      } else {
        editor.chain().focus().insertContent(raw).run();
      }
    });
    return true;
  }

  return false;
}
