import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongodb';
import Note from '@/models/Note';
import { buildNotePatch, isValidNoteId, serializeNote } from '@/lib/note-mapper';
import {
  createMemoryTempNote,
  deleteMemoryTempNote,
  extractClientIp,
  hashClientIp,
  isMongoConfigured,
  listMemoryTempNotes,
  TEMP_NOTE_TTL_MS,
  updateMemoryTempNote,
} from '@/lib/temp-server';

function serializeTempMemory(note: ReturnType<typeof listMemoryTempNotes>[number]) {
  return {
    id: note.id,
    title: note.title,
    content: note.content,
    tags: note.tags,
    color: note.color,
    isPinned: note.isPinned,
    updatedAt: note.updatedAt,
    expiresAt: note.expiresAt,
  };
}

// GET /api/temp/notes - list non-expired IP-scoped 6-minute temporary notes
export async function GET(request: Request) {
  try {
    const ipHash = hashClientIp(extractClientIp(request));

    if (!isMongoConfigured()) {
      const notes = listMemoryTempNotes(ipHash).map(serializeTempMemory);
      return NextResponse.json({
        storage: 'memory',
        ttlMs: TEMP_NOTE_TTL_MS,
        notes,
      });
    }

    await dbConnect();
    const now = new Date();
    await Note.deleteMany({
      ownerType: 'temp',
      ipHash,
      expiresAt: { $lte: now },
    });

    const docs = await Note.find({
      ownerType: 'temp',
      ipHash,
      expiresAt: { $gt: now },
    })
      .sort({ isPinned: -1, updatedAt: -1 })
      .lean();

    return NextResponse.json({
      storage: 'mongodb',
      ttlMs: TEMP_NOTE_TTL_MS,
      notes: docs.map((d) => serializeNote(d as unknown as Record<string, unknown>)),
    });
  } catch (error) {
    console.error('GET /api/temp/notes error:', error);
    return NextResponse.json({ error: 'Failed to load temporary notes' }, { status: 500 });
  }
}

// POST /api/temp/notes - create temporary 6-minute note(s) tied to caller IP
export async function POST(request: Request) {
  try {
    const ipHash = hashClientIp(extractClientIp(request));
    const body = await request.json().catch(() => ({}));

    if (!isMongoConfigured()) {
      if (Array.isArray(body.notes)) {
        const created = body.notes.slice(0, 50).map((item: Record<string, unknown>) =>
          serializeTempMemory(
            createMemoryTempNote(ipHash, {
              title: typeof item.title === 'string' ? item.title : undefined,
              content: typeof item.content === 'string' ? item.content : undefined,
              tags: Array.isArray(item.tags) ? item.tags : [],
              color: typeof item.color === 'string' ? item.color : 'default',
              isPinned: Boolean(item.isPinned),
            })
          )
        );
        return NextResponse.json({ storage: 'memory', notes: created }, { status: 201 });
      }

      const note = serializeTempMemory(
        createMemoryTempNote(ipHash, {
          title: typeof body.title === 'string' ? body.title : undefined,
          content: typeof body.content === 'string' ? body.content : undefined,
          tags: Array.isArray(body.tags) ? body.tags : [],
          color: typeof body.color === 'string' ? body.color : 'default',
          isPinned: Boolean(body.isPinned),
        })
      );
      return NextResponse.json({ storage: 'memory', note }, { status: 201 });
    }

    await dbConnect();
    const expiresAt = new Date(Date.now() + TEMP_NOTE_TTL_MS);

    if (Array.isArray(body.notes)) {
      const created = await Promise.all(
        body.notes.slice(0, 50).map((item: Record<string, unknown>) =>
          Note.create({
            title: typeof item.title === 'string' && item.title.trim() ? item.title.trim() : 'Untitled',
            content: typeof item.content === 'string' ? item.content : '',
            ownerType: 'temp',
            ipHash,
            expiresAt,
            tags: Array.isArray(item.tags) ? item.tags : [],
            color: typeof item.color === 'string' ? item.color : 'default',
            isPinned: Boolean(item.isPinned),
          })
        )
      );
      return NextResponse.json(
        {
          storage: 'mongodb',
          notes: created.map((d) => serializeNote(d.toObject() as unknown as Record<string, unknown>)),
        },
        { status: 201 }
      );
    }

    const created = await Note.create({
      title: typeof body.title === 'string' && body.title.trim() ? body.title.trim() : 'Untitled',
      content: typeof body.content === 'string' ? body.content : '',
      ownerType: 'temp',
      ipHash,
      expiresAt,
      tags: Array.isArray(body.tags) ? body.tags : [],
      color: typeof body.color === 'string' ? body.color : 'default',
      isPinned: Boolean(body.isPinned),
    });

    return NextResponse.json(
      {
        storage: 'mongodb',
        note: serializeNote(created.toObject() as unknown as Record<string, unknown>),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST /api/temp/notes error:', error);
    return NextResponse.json({ error: 'Failed to create temporary note' }, { status: 500 });
  }
}

// PUT /api/temp/notes - update an active temporary IP note (before expiry)
export async function PUT(request: Request) {
  try {
    const ipHash = hashClientIp(extractClientIp(request));
    const body = await request.json();
    const id = body.id;

    if (!isMongoConfigured()) {
      if (typeof id !== 'string' || !id) {
        return NextResponse.json({ error: 'Note ID is required' }, { status: 400 });
      }
      const updated = updateMemoryTempNote(ipHash, id, {
        title: body.title,
        content: body.content,
        tags: body.tags,
        color: body.color,
        isPinned: body.isPinned,
      });
      if (!updated) {
        return NextResponse.json({ error: 'Temporary note expired or not found' }, { status: 404 });
      }
      return NextResponse.json({ storage: 'memory', note: serializeTempMemory(updated) });
    }

    if (!isValidNoteId(id)) {
      return NextResponse.json({ error: 'Valid note ID is required' }, { status: 400 });
    }

    await dbConnect();
    const now = new Date();
    const updated = await Note.findOneAndUpdate(
      { _id: id, ownerType: 'temp', ipHash, expiresAt: { $gt: now } },
      { $set: buildNotePatch(body) },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: 'Temporary note expired or not found' }, { status: 404 });
    }

    return NextResponse.json({
      storage: 'mongodb',
      note: serializeNote(updated as unknown as Record<string, unknown>),
    });
  } catch (error) {
    console.error('PUT /api/temp/notes error:', error);
    return NextResponse.json({ error: 'Failed to update temporary note' }, { status: 500 });
  }
}

// DELETE /api/temp/notes - delete one temporary note (?id=...) or all (?all=true)
export async function DELETE(request: Request) {
  try {
    const ipHash = hashClientIp(extractClientIp(request));
    const { searchParams } = new URL(request.url);
    const all = searchParams.get('all') === 'true';
    const id = searchParams.get('id');

    if (!isMongoConfigured()) {
      if (all) {
        deleteMemoryTempNote(ipHash, null);
        return NextResponse.json({ success: true });
      }
      if (!id) {
        return NextResponse.json({ error: 'Note ID is required' }, { status: 400 });
      }
      const removed = deleteMemoryTempNote(ipHash, id);
      if (!removed) {
        return NextResponse.json({ error: 'Temporary note not found' }, { status: 404 });
      }
      return NextResponse.json({ success: true });
    }

    await dbConnect();
    if (all) {
      await Note.deleteMany({ ownerType: 'temp', ipHash });
      return NextResponse.json({ success: true });
    }

    if (!isValidNoteId(id)) {
      return NextResponse.json({ error: 'Valid note ID is required' }, { status: 400 });
    }

    const deleted = await Note.findOneAndDelete({
      _id: id,
      ownerType: 'temp',
      ipHash,
    });
    if (!deleted) {
      return NextResponse.json({ error: 'Temporary note not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/temp/notes error:', error);
    return NextResponse.json({ error: 'Failed to delete temporary note' }, { status: 500 });
  }
}
