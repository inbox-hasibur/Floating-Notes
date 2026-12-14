import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongodb';
import Note from '@/models/Note';
import { resolveKeywordFromRequest } from '@/lib/keyword-server';
import { buildNotePatch, isValidNoteId, serializeNote } from '@/lib/note-mapper';

// GET /api/keyword/notes - fetch all notes in the active keyword space
export async function GET(request: Request) {
  try {
    const kw = resolveKeywordFromRequest(request);
    if (!kw.ok || !kw.keywordHash) {
      return NextResponse.json({ error: kw.error || 'Keyword required' }, { status: 401 });
    }

    await dbConnect();
    const docs = await Note.find({
      ownerType: 'keyword',
      keywordHash: kw.keywordHash,
    })
      .sort({ isPinned: -1, updatedAt: -1 })
      .lean();

    return NextResponse.json({
      keyword: kw.normalized,
      notes: docs.map((d) => serializeNote(d as unknown as Record<string, unknown>)),
    });
  } catch (error) {
    console.error('GET /api/keyword/notes error:', error);
    return NextResponse.json({ error: 'Failed to fetch keyword notes' }, { status: 500 });
  }
}

// POST /api/keyword/notes - create one or bulk-import notes in the active keyword space
export async function POST(request: Request) {
  try {
    const kw = resolveKeywordFromRequest(request);
    if (!kw.ok || !kw.keywordHash) {
      return NextResponse.json({ error: kw.error || 'Keyword required' }, { status: 401 });
    }

    const body = await request.json();
    await dbConnect();

    if (Array.isArray(body.notes)) {
      const created = await Promise.all(
        body.notes.slice(0, 100).map((item: Record<string, unknown>) =>
          Note.create({
            title: typeof item.title === 'string' && item.title.trim() ? item.title.trim() : 'Untitled',
            content: typeof item.content === 'string' ? item.content : '',
            ownerType: 'keyword',
            keywordHash: kw.keywordHash,
            tags: Array.isArray(item.tags) ? item.tags : [],
            color: typeof item.color === 'string' ? item.color : 'default',
            isPinned: Boolean(item.isPinned),
          })
        )
      );
      return NextResponse.json(
        { notes: created.map((d) => serializeNote(d.toObject() as unknown as Record<string, unknown>)) },
        { status: 201 }
      );
    }

    const created = await Note.create({
      title: typeof body.title === 'string' && body.title.trim() ? body.title.trim() : 'Untitled',
      content: typeof body.content === 'string' ? body.content : '',
      ownerType: 'keyword',
      keywordHash: kw.keywordHash,
      tags: Array.isArray(body.tags) ? body.tags : [],
      color: typeof body.color === 'string' ? body.color : 'default',
      isPinned: Boolean(body.isPinned),
    });

    return NextResponse.json(
      { note: serializeNote(created.toObject() as unknown as Record<string, unknown>) },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST /api/keyword/notes error:', error);
    return NextResponse.json({ error: 'Failed to create keyword note' }, { status: 500 });
  }
}

// PUT /api/keyword/notes - update a note inside the active keyword space
export async function PUT(request: Request) {
  try {
    const kw = resolveKeywordFromRequest(request);
    if (!kw.ok || !kw.keywordHash) {
      return NextResponse.json({ error: kw.error || 'Keyword required' }, { status: 401 });
    }

    const body = await request.json();
    if (!isValidNoteId(body.id)) {
      return NextResponse.json({ error: 'Valid note ID is required' }, { status: 400 });
    }

    await dbConnect();
    const updated = await Note.findOneAndUpdate(
      { _id: body.id, ownerType: 'keyword', keywordHash: kw.keywordHash },
      { $set: buildNotePatch(body) },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: 'Note not found' }, { status: 404 });
    }

    return NextResponse.json({
      note: serializeNote(updated as unknown as Record<string, unknown>),
    });
  } catch (error) {
    console.error('PUT /api/keyword/notes error:', error);
    return NextResponse.json({ error: 'Failed to update keyword note' }, { status: 500 });
  }
}

// DELETE /api/keyword/notes - delete a note inside the active keyword space
export async function DELETE(request: Request) {
  try {
    const kw = resolveKeywordFromRequest(request);
    if (!kw.ok || !kw.keywordHash) {
      return NextResponse.json({ error: kw.error || 'Keyword required' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!isValidNoteId(id)) {
      return NextResponse.json({ error: 'Valid note ID is required' }, { status: 400 });
    }

    await dbConnect();
    const deleted = await Note.findOneAndDelete({
      _id: id,
      ownerType: 'keyword',
      keywordHash: kw.keywordHash,
    });

    if (!deleted) {
      return NextResponse.json({ error: 'Note not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/keyword/notes error:', error);
    return NextResponse.json({ error: 'Failed to delete keyword note' }, { status: 500 });
  }
}
