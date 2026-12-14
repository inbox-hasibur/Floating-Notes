import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { getAuthOptions } from '@/lib/auth';
import dbConnect from '@/lib/db/mongodb';
import Note from '@/models/Note';
import { buildNotePatch, isValidNoteId, serializeNote } from '@/lib/note-mapper';

// GET /api/notes - fetch all notes for the logged-in user
export async function GET() {
  try {
    const session = await getServerSession(await getAuthOptions());
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();
    const docs = await Note.find({
      userId: session.user.id,
      ownerType: { $ne: 'keyword' },
    })
      .sort({ isPinned: -1, updatedAt: -1 })
      .lean();

    return NextResponse.json({
      notes: docs.map((d) => serializeNote(d as unknown as Record<string, unknown>)),
    });
  } catch (error) {
    console.error('GET /api/notes error:', error);
    return NextResponse.json({ error: 'Failed to fetch notes' }, { status: 500 });
  }
}

// POST /api/notes - create one or bulk-import notes for the logged-in user
export async function POST(request: Request) {
  try {
    const session = await getServerSession(await getAuthOptions());
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    await dbConnect();

    if (Array.isArray(body.notes)) {
      const created = await Promise.all(
        body.notes.slice(0, 100).map((item: Record<string, unknown>) =>
          Note.create({
            title: typeof item.title === 'string' && item.title.trim() ? item.title.trim() : 'Untitled',
            content: typeof item.content === 'string' ? item.content : '',
            ownerType: 'user',
            userId: session.user.id,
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

    const note = await Note.create({
      title: typeof body.title === 'string' && body.title.trim() ? body.title.trim() : 'Untitled',
      content: typeof body.content === 'string' ? body.content : '',
      ownerType: 'user',
      userId: session.user.id,
      tags: Array.isArray(body.tags) ? body.tags : [],
      color: typeof body.color === 'string' ? body.color : 'default',
      isPinned: Boolean(body.isPinned),
    });

    return NextResponse.json(
      { note: serializeNote(note.toObject() as unknown as Record<string, unknown>) },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST /api/notes error:', error);
    return NextResponse.json({ error: 'Failed to create note' }, { status: 500 });
  }
}

// PUT /api/notes - update a note owned by the logged-in user
export async function PUT(request: Request) {
  try {
    const session = await getServerSession(await getAuthOptions());
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    if (!isValidNoteId(body.id)) {
      return NextResponse.json({ error: 'Valid note ID is required' }, { status: 400 });
    }

    await dbConnect();
    const note = await Note.findOneAndUpdate(
      { _id: body.id, userId: session.user.id, ownerType: { $ne: 'keyword' } },
      { $set: buildNotePatch(body) },
      { new: true }
    ).lean();

    if (!note) {
      return NextResponse.json({ error: 'Note not found' }, { status: 404 });
    }

    return NextResponse.json({
      note: serializeNote(note as unknown as Record<string, unknown>),
    });
  } catch (error) {
    console.error('PUT /api/notes error:', error);
    return NextResponse.json({ error: 'Failed to update note' }, { status: 500 });
  }
}

// DELETE /api/notes - delete a note owned by the logged-in user
export async function DELETE(request: Request) {
  try {
    const session = await getServerSession(await getAuthOptions());
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!isValidNoteId(id)) {
      return NextResponse.json({ error: 'Valid note ID is required' }, { status: 400 });
    }

    await dbConnect();
    const note = await Note.findOneAndDelete({
      _id: id,
      userId: session.user.id,
      ownerType: { $ne: 'keyword' },
    });

    if (!note) {
      return NextResponse.json({ error: 'Note not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/notes error:', error);
    return NextResponse.json({ error: 'Failed to delete note' }, { status: 500 });
  }
}
