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
import { buildNotePatch, isValidNoteId, serializeNote } from './note-mapper.ts';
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

describe('exporter utilities', () => {
  it('converts TipTap HTML to Markdown and decodes entities properly', () => {
    const html = '<h1>Plan</h1><p>Use <strong>A &amp; B</strong> &lt;tag&gt;</p><ul><li><p>First</p></li></ul>';
    const md = htmlToMarkdown(html);
    assert.match(md, /# Plan/);
    assert.match(md, /\*\*A & B\*\* <tag>/);
    assert.match(md, /- First/);
  });

  it('preserves line breaks in plain text and escapes title in HTML export', () => {
    const txt = htmlToPlainText('<p>Line one</p><p>Line two</p>');
    assert.equal(txt, 'Line one\nLine two');
    const wrapped = wrapHtml('<script>alert(1)</script>', '<p>Safe</p>');
    assert.match(wrapped, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
    assert.equal(sanitizeFilename('Work: Note / #1?'), 'Work_Note_#1');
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
