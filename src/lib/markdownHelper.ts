/**
 * Markdown Detection & Conversion Utilities
 */

function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeAttr(text: string): string {
  return escapeHtmlText(text).replace(/'/g, '&#39;');
}

/**
 * Heuristic check to detect whether pasted plain text contains Markdown syntax.
 */
export function looksLikeMarkdown(text: string): boolean {
  if (!text || text.trim().length < 3) return false;
  const patterns = [
    /^#{1,6}\s+\S/m,
    /^\s*[-*+]\s+\S/m,
    /^\s*\d+\.\s+\S/m,
    /^\s*>\s+\S/m,
    /```[\s\S]*?```/,
    /\*\*[^*\n]+\*\*/,
    /!\[[^\]]*\]\([^)]+\)/,
    /\[[^\]]+\]\([^)]+\)/,
    /\$\$[\s\S]+?\$\$/,
  ];
  return patterns.some((re) => re.test(text));
}

function formatInlineMarkdown(raw: string): string {
  // Extract inline math ($...$) and inline code (`...`) before escaping
  const tokens: string[] = [];
  const stash = (html: string) => {
    const idx = tokens.length;
    tokens.push(html);
    return `\u0000TOK${idx}\u0000`;
  };

  let s = raw;

  // Inline code
  s = s.replace(/`([^`\n]+)`/g, (_, code: string) =>
    stash(`<code>${escapeHtmlText(code)}</code>`)
  );

  // Inline math $...$ (single dollar, non-empty, no leading/trailing space)
  s = s.replace(/(?<!\\)\$(?!\s)([^$\n]+?)(?<!\s)\$/g, (_, latex: string) =>
    stash(`<span data-math="inline" data-latex="${escapeAttr(latex)}">${escapeHtmlText(latex)}</span>`)
  );

  // Markdown images ![alt](url)
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt: string, src: string) => {
    const safeSrc = /^(https?:|data:image\/|\/)/i.test(src) ? src : '';
    if (!safeSrc) return escapeHtmlText(alt);
    return stash(`<img src="${escapeAttr(safeSrc)}" alt="${escapeAttr(alt)}" />`);
  });

  // Markdown links [label](url)
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, (_, label: string, href: string) =>
    stash(`<a href="${escapeAttr(href)}" target="_blank" rel="noopener noreferrer">${escapeHtmlText(label)}</a>`)
  );

  s = escapeHtmlText(s);

  // Bold, italic, strikethrough
  s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/__([^_\n]+)__/g, '<strong>$1</strong>');
  s = s.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
  s = s.replace(/~~([^~\n]+)~~/g, '<s>$1</s>');

  return s.replace(/\u0000TOK(\d+)\u0000/g, (_, idx) => tokens[Number(idx)] ?? '');
}

/**
 * Convert Markdown source into TipTap-compatible HTML.
 */
export function markdownToHtml(markdown: string): string {
  const blocks: string[] = [];
  const normalized = (markdown || '').replace(/\r\n/g, '\n');

  // Protect fenced code blocks and $$...$$ display math blocks
  const blockPlaceholders: string[] = [];
  const stashBlock = (html: string) => {
    const idx = blockPlaceholders.length;
    blockPlaceholders.push(html);
    return `\n@@BLOCK_${idx}@@\n`;
  };

  let text = normalized.replace(/```[^\n]*\n([\s\S]*?)```/g, (_, code: string) =>
    stashBlock(`<pre><code>${escapeHtmlText(code.replace(/\n$/, ''))}</code></pre>`)
  );

  text = text.replace(/\$\$([\s\S]+?)\$\$/g, (_, latex: string) =>
    stashBlock(`<div data-math="block" data-latex="${escapeAttr(latex.trim())}">${escapeHtmlText(latex.trim())}</div>`)
  );

  const lines = text.split('\n');
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    const phMatch = trimmed.match(/^@@BLOCK_(\d+)@@$/);
    if (phMatch) {
      blocks.push(blockPlaceholders[Number(phMatch[1])] || '');
      i++;
      continue;
    }

    if (/^(?:-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push('<hr>');
      i++;
      continue;
    }

    const headingMatch = line.match(/^(#{1,3})\s+(.*)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      blocks.push(`<h${level}>${formatInlineMarkdown(headingMatch[2].trim())}</h${level}>`);
      i++;
      continue;
    }

    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push(`<blockquote><p>${quoteLines.map(formatInlineMarkdown).join('<br>')}</p></blockquote>`);
      continue;
    }

    if (/^\s*[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(`<li><p>${formatInlineMarkdown(lines[i].replace(/^\s*[-*+]\s+/, ''))}</p></li>`);
        i++;
      }
      blocks.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(`<li><p>${formatInlineMarkdown(lines[i].replace(/^\s*\d+\.\s+/, ''))}</p></li>`);
        i++;
      }
      blocks.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^@@BLOCK_\d+@@$/.test(lines[i].trim()) &&
      !/^#{1,3}\s+/.test(lines[i]) &&
      !lines[i].trim().startsWith('>') &&
      !/^\s*[-*+]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^(?:-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    if (paraLines.length > 0) {
      blocks.push(`<p>${paraLines.map(formatInlineMarkdown).join('<br>')}</p>`);
    }
  }

  return blocks.join('');
}
