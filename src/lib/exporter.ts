/**
 * Multi-Format Exporter
 *
 * Exports notes as Markdown (.md), Plain Text (.txt), or standalone HTML (.html).
 */

/**
 * Convert TipTap HTML content to clean Markdown.
 */
export function htmlToMarkdown(html: string): string {
  let md = html || '';

  // Headings
  md = md.replace(/<h1[^>]*>(.*?)<\/h1>/gis, '# $1\n\n');
  md = md.replace(/<h2[^>]*>(.*?)<\/h2>/gis, '## $1\n\n');
  md = md.replace(/<h3[^>]*>(.*?)<\/h3>/gis, '### $1\n\n');

  // Code blocks before inline code
  md = md.replace(/<pre[^>]*><code[^>]*>([\s\S]*?)<\/code><\/pre>/gi, '```\n$1\n```\n\n');
  md = md.replace(/<code[^>]*>(.*?)<\/code>/gis, '`$1`');

  // Inline styles
  md = md.replace(/<(?:strong|b)[^>]*>(.*?)<\/(?:strong|b)>/gis, '**$1**');
  md = md.replace(/<(?:em|i)[^>]*>(.*?)<\/(?:em|i)>/gis, '*$1*');
  md = md.replace(/<(?:s|del)[^>]*>(.*?)<\/(?:s|del)>/gis, '~~$1~~');
  md = md.replace(/<u[^>]*>(.*?)<\/u>/gis, '$1');

  // Blockquotes
  md = md.replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gis, (_, inner: string) => {
    const cleaned = inner.replace(/<\/?p[^>]*>/gi, '\n').trim();
    return cleaned
      .split('\n')
      .map((line) => `> ${line.trim()}`)
      .join('\n') + '\n\n';
  });

  // Lists (handle nested <p> emitted by TipTap inside <li>)
  md = md.replace(/<li[^>]*>\s*<p[^>]*>([\s\S]*?)<\/p>\s*<\/li>/gis, '- $1\n');
  md = md.replace(/<li[^>]*>([\s\S]*?)<\/li>/gis, '- $1\n');
  md = md.replace(/<ul[^>]*>/gi, '');
  md = md.replace(/<\/ul>/gi, '\n');
  md = md.replace(/<ol[^>]*>/gi, '');
  md = md.replace(/<\/ol>/gi, '\n');

  // Horizontal rules, paragraphs & line breaks
  md = md.replace(/<hr\s*\/?>/gi, '\n---\n\n');
  md = md.replace(/<p[^>]*>([\s\S]*?)<\/p>/gis, '$1\n\n');
  md = md.replace(/<br\s*\/?>/gi, '\n');

  // Strip remaining HTML tags
  md = md.replace(/<[^>]*>/g, '');

  // Decode HTML entities safely
  md = md
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, '&');

  md = md.replace(/\n{3,}/g, '\n\n');
  return md.trim();
}

/**
 * Strip HTML tags while preserving paragraph and list line breaks.
 */
export function htmlToPlainText(html: string): string {
  const withBreaks = (html || '')
    .replace(/<\/(?:p|div|h1|h2|h3|li|blockquote|pre)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n');

  if (typeof document !== 'undefined') {
    const div = document.createElement('div');
    div.innerHTML = withBreaks;
    return (div.textContent || div.innerText || '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  return withBreaks
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Wrap note content in a standalone styled HTML document.
 */
export function wrapHtml(title: string, content: string): string {
  const safeTitle = escapeHtml(title || 'Note');
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${safeTitle}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      max-width: 760px;
      margin: 0 auto;
      padding: 40px 24px;
      color: #0f172a;
      background: #ffffff;
      line-height: 1.7;
    }
    h1.doc-title { font-size: 2em; margin-bottom: 20px; border-bottom: 1px solid #e2e8f0; padding-bottom: 12px; }
    h1 { font-size: 1.65em; margin: 20px 0 8px; }
    h2 { font-size: 1.35em; margin: 18px 0 8px; }
    p { margin-bottom: 14px; }
    pre { background: #f1f5f9; padding: 14px; border-radius: 8px; overflow-x: auto; margin: 14px 0; }
    code { background: #f1f5f9; padding: 2px 6px; border-radius: 4px; font-size: 0.9em; }
    pre code { background: none; padding: 0; }
    blockquote { border-left: 3px solid #2563eb; padding-left: 14px; color: #475569; margin: 14px 0; }
    ul, ol { padding-left: 24px; margin-bottom: 14px; }
    li { margin-bottom: 4px; }
    hr { border: none; border-top: 1px solid #e2e8f0; margin: 20px 0; }
  </style>
</head>
<body>
  <h1 class="doc-title">${safeTitle}</h1>
  ${content}
</body>
</html>`;
}

function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Sanitize a note title into a safe filename.
 */
export function sanitizeFilename(name: string): string {
  return (
    name
      .replace(/[<>:"/\\|?*]/g, '')
      .replace(/\s+/g, '_')
      .substring(0, 100) || 'note'
  );
}

/**
 * Export a note as Markdown (.md).
 */
export function exportAsMarkdown(title: string, htmlContent: string) {
  const md = htmlToMarkdown(htmlContent);
  const header = `# ${title || 'Untitled Note'}\n\n`;
  downloadFile(header + md, `${sanitizeFilename(title)}.md`, 'text/markdown');
}

/**
 * Export a note as Plain Text (.txt).
 */
export function exportAsPlainText(title: string, htmlContent: string) {
  const safeTitle = title || 'Untitled Note';
  const text = htmlToPlainText(htmlContent);
  const header = `${safeTitle}\n${'='.repeat(Math.min(safeTitle.length, 60))}\n\n`;
  downloadFile(header + text, `${sanitizeFilename(safeTitle)}.txt`, 'text/plain');
}

/**
 * Export a note as standalone HTML (.html).
 */
export function exportAsHtml(title: string, htmlContent: string) {
  const fullHtml = wrapHtml(title, htmlContent);
  downloadFile(fullHtml, `${sanitizeFilename(title)}.html`, 'text/html');
}
