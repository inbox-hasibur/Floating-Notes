import mongoose from 'mongoose';

export interface SerializedCloudNote {
  id: string;
  title: string;
  content: string;
  tags: string[];
  color: string;
  group: string;
  sortOrder: number;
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
    group: typeof doc.group === 'string' ? doc.group.trim() : '',
    sortOrder: typeof doc.sortOrder === 'number' && Number.isFinite(doc.sortOrder) ? doc.sortOrder : 0,
    isPinned: Boolean(doc.isPinned),
    updatedAt: Number.isFinite(updatedAt) ? updatedAt : Date.now(),
    ...(expiresAt && Number.isFinite(expiresAt) ? { expiresAt } : {}),
  };
}

/**
 * Normalize and sanitize fields for creating a note across User, Keyword, and Temp endpoints.
 */
export function extractNoteCreateFields(item: Record<string, unknown>) {
  return {
    title: typeof item.title === 'string' && item.title.trim() ? item.title.trim() : 'Untitled',
    content: typeof item.content === 'string' ? item.content : '',
    tags: Array.isArray(item.tags) ? item.tags.filter((t): t is string => typeof t === 'string').slice(0, 12) : [],
    color: typeof item.color === 'string' ? item.color : 'default',
    group: typeof item.group === 'string' ? item.group.trim().slice(0, 40) : '',
    sortOrder: typeof item.sortOrder === 'number' && Number.isFinite(item.sortOrder) ? item.sortOrder : 0,
    isPinned: Boolean(item.isPinned),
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
  if (typeof body.group === 'string') {
    patch.group = body.group.trim().slice(0, 40);
  }
  if (typeof body.sortOrder === 'number' && Number.isFinite(body.sortOrder)) {
    patch.sortOrder = body.sortOrder;
  }
  if (typeof body.isPinned === 'boolean') {
    patch.isPinned = body.isPinned;
  }

  return patch;
}
