import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeKeyword,
  validateKeyword,
  assessKeywordStrength,
  generateKeywordSuggestion,
} from './keyword.ts';
import {
  htmlToMarkdown,
  htmlToPlainText,
  wrapHtml,
  sanitizeFilename,
} from './exporter.ts';
import { looksLikeMarkdown, markdownToHtml } from './markdownHelper.ts';
import { buildNotePatch, isValidNoteId, serializeNote } from './note-mapper.ts';
import {
  extractClientIp,
  hashClientIp,
  createMemoryTempNote,
  listMemoryTempNotes,
  updateMemoryTempNote,
  deleteMemoryTempNote,
  TEMP_NOTE_TTL_MS,
} from './temp-server.ts';
import { useNoteStore } from '../store/useNoteStore.ts';

describe('keyword utilities', () => {
  it('normalizes whitespace and casing', () => {
    assert.equal(normalizeKeyword('  Cedar   Desk 48 '), 'cedar desk 48');
  });

  it('rejects too-short keywords and accepts valid ones', () => {
    assert.equal(validateKeyword('ab').ok, false);
    const ok = validateKeyword('  My-Pad-42 ');
    assert.equal(ok.ok, true);
    assert.equal(ok.normalized, 'my-pad-42');
  });

  it('flags common/short keywords as weak and multi-word numbered ones as strong', () => {
    assert.equal(assessKeywordStrength('notes').level, 'weak');
    assert.equal(assessKeywordStrength('cedar-pocket-482').level, 'strong');
    assert.match(generateKeywordSuggestion(), /^[a-z]+-[a-z]+-\d{3}$/);
  });
});

describe('markdown, math & exporter utilities', () => {
  it('detects markdown and converts headings, lists, images, and LaTeX math', () => {
    const md = [
      '# Physics',
      '',
      'Energy $E=mc^2$ and **bold**.',
      '',
      '$$\\int_0^1 x^2\\,dx = \\frac{1}{3}$$',
      '',
      '- Item one',
      '![chart](https://example.com/a.png)',
    ].join('\n');

    assert.equal(looksLikeMarkdown(md), true);
    assert.equal(looksLikeMarkdown('plain single sentence'), false);

    const html = markdownToHtml(md);
    assert.match(html, /<h1>Physics<\/h1>/);
    assert.match(html, /data-math="inline" data-latex="E=mc\^2"/);
    assert.match(html, /data-math="block" data-latex="\\int_0\^1 x\^2\\,dx = \\frac\{1\}\{3\}"/);
    assert.match(html, /<img src="https:\/\/example\.com\/a\.png" alt="chart" \/>/);

    const roundTripMd = htmlToMarkdown(html);
    assert.match(roundTripMd, /# Physics/);
    assert.match(roundTripMd, /\$E=mc\^2\$/);
    assert.match(roundTripMd, /\$\$[\s\S]*\\int_0\^1/);
    assert.match(roundTripMd, /!\[chart\]\(https:\/\/example\.com\/a\.png\)/);
  });

  it('decodes entities, preserves math in plain text, and escapes title in HTML export', () => {
    const html = '<h1>Plan</h1><p>Use <strong>A &amp; B</strong> &lt;tag&gt;</p><span data-math="inline" data-latex="x^2">x^2</span>';
    const md = htmlToMarkdown(html);
    assert.match(md, /\*\*A & B\*\* <tag>/);
    assert.match(md, /\$x\^2\$/);

    const txt = htmlToPlainText('<p>Line one</p><p>Line two</p>');
    assert.equal(txt, 'Line one\nLine two');
    const wrapped = wrapHtml('<script>alert(1)</script>', '<p>Safe</p>');
    assert.match(wrapped, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
    assert.equal(sanitizeFilename('Work: Note / #1?'), 'Work_Note_#1');
  });
});

describe('temp IP-scoped 6-minute notes', () => {
  it('extracts IP, creates/updates/deletes temporary notes with 6-minute TTL', () => {
    const req = new Request('http://localhost/api/temp/notes', {
      headers: { 'x-forwarded-for': '203.0.113.10, 10.0.0.1' },
    });
    const ip = extractClientIp(req);
    assert.equal(ip, '203.0.113.10');
    const ipHash = hashClientIp(ip);

    deleteMemoryTempNote(ipHash, null);
    const created = createMemoryTempNote(ipHash, { title: 'Quick IP Snippet', content: '<p>Hi</p>' });
    assert.ok(created.expiresAt - created.updatedAt >= TEMP_NOTE_TTL_MS - 100);

    const listed = listMemoryTempNotes(ipHash);
    assert.equal(listed.length, 1);
    assert.equal(listed[0].id, created.id);

    const updated = updateMemoryTempNote(ipHash, created.id, { title: 'Updated IP Note' });
    assert.equal(updated?.title, 'Updated IP Note');

    assert.equal(deleteMemoryTempNote(ipHash, created.id), true);
    assert.equal(listMemoryTempNotes(ipHash).length, 0);
  });
});

describe('note mapper', () => {
  it('validates ObjectIds and builds partial patches safely', () => {
    assert.equal(isValidNoteId('507f1f77bcf86cd799439011'), true);
    assert.equal(isValidNoteId('local-123'), false);

    const patch = buildNotePatch({ title: 'Updated', content: '<p>Hi</p>' });
    assert.equal(patch.title, 'Updated');
    assert.equal('tags' in patch, false);
    assert.equal('color' in patch, false);

    const serialized = serializeNote({
      _id: '507f1f77bcf86cd799439011',
      title: 'Cloud',
      content: '<p>Body</p>',
      tags: ['work'],
      color: 'blue',
      isPinned: true,
      updatedAt: new Date('2026-07-01T00:00:00Z'),
    });
    assert.equal(serialized.id, '507f1f77bcf86cd799439011');
    assert.equal(serialized.isPinned, true);
    assert.equal(serialized.color, 'blue');
  });
});

describe('useNoteStore state actions', () => {
  it('creates, updates, replaces ID, pins, and deletes notes', () => {
    useNoteStore.setState({
      notes: [],
      activeNoteId: null,
      workspaceMode: 'local',
      activeKeyword: '',
      searchQuery: '',
    });

    const created = useNoteStore.getState().addNote({ title: 'Draft' });
    assert.equal(useNoteStore.getState().activeNoteId, created.id);

    useNoteStore.getState().updateNote(created.id, { isPinned: true, tags: ['daily'] });
    assert.equal(useNoteStore.getState().notes[0].isPinned, true);
    assert.deepEqual(useNoteStore.getState().notes[0].tags, ['daily']);

    useNoteStore.getState().replaceNote(created.id, {
      id: '507f1f77bcf86cd799439011',
      title: 'Draft',
      content: '',
      tags: ['daily'],
      color: 'default',
      isPinned: true,
      updatedAt: Date.now() + 100,
    });
    assert.equal(useNoteStore.getState().activeNoteId, '507f1f77bcf86cd799439011');

    useNoteStore.getState().deleteNote('507f1f77bcf86cd799439011');
    assert.equal(useNoteStore.getState().notes.length, 0);
    assert.equal(useNoteStore.getState().activeNoteId, null);
  });
});
