import mongoose from 'mongoose';

export interface SerializedCloudNote {
  id: string;
  title: string;
  content: string;
  tags: string[];
  color: string;
  isPinned: boolean;
  updatedAt: number;
  expiresAt?: number | null;
}

/**
 * Validate whether a string is a valid MongoDB ObjectId.
 */
export function isValidNoteId(id: unknown): id is string {
  return typeof id === 'string' && mongoose.Types.ObjectId.isValid(id);
}

/**
 * Serialize a Mongoose/Mongo note document into the client Note shape.
 */
export function serializeNote(doc: Record<string, unknown>): SerializedCloudNote {
  const updatedRaw = doc.updatedAt;
  const updatedAt =
    updatedRaw instanceof Date
      ? updatedRaw.getTime()
      : typeof updatedRaw === 'string' || typeof updatedRaw === 'number'
        ? new Date(updatedRaw).getTime()
        : Date.now();

  const expiresRaw = doc.expiresAt;
  const expiresAt =
    expiresRaw instanceof Date
      ? expiresRaw.getTime()
      : typeof expiresRaw === 'string' || typeof expiresRaw === 'number'
        ? new Date(expiresRaw).getTime()
        : null;

  return {
    id: String(doc._id),
    title: typeof doc.title === 'string' && doc.title.trim() ? doc.title : 'Untitled',
    content: typeof doc.content === 'string' ? doc.content : '',
    tags: Array.isArray(doc.tags) ? doc.tags.filter((t): t is string => typeof t === 'string') : [],
    color: typeof doc.color === 'string' ? doc.color : 'default',
    isPinned: Boolean(doc.isPinned),
    updatedAt: Number.isFinite(updatedAt) ? updatedAt : Date.now(),
    ...(expiresAt && Number.isFinite(expiresAt) ? { expiresAt } : {}),
  };
}

/**
 * Build a partial $set update object containing only explicitly provided fields.
 */
export function buildNotePatch(body: Record<string, unknown>): Record<string, unknown> {
  const patch: Record<string, unknown> = {
    updatedAt: new Date(),
  };

  if (typeof body.title === 'string') {
    patch.title = body.title.trim() || 'Untitled';
  }
  if (typeof body.content === 'string') {
    patch.content = body.content;
  }
  if (Array.isArray(body.tags)) {
    patch.tags = body.tags.filter((t): t is string => typeof t === 'string').slice(0, 12);
  }
  if (typeof body.color === 'string') {
    patch.color = body.color;
  }
  if (typeof body.isPinned === 'boolean') {
    patch.isPinned = body.isPinned;
  }

  return patch;
}
