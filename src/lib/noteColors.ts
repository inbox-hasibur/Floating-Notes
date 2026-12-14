import type { NoteColor } from '@/store/useNoteStore';

export const NOTE_COLORS: Array<{
  id: NoteColor;
  label: string;
  swatch: string;
}> = [
  { id: 'default', label: 'Default', swatch: '#64748b' },
  { id: 'blue', label: 'Blue', swatch: '#3b82f6' },
  { id: 'emerald', label: 'Emerald', swatch: '#10b981' },
  { id: 'amber', label: 'Amber', swatch: '#f59e0b' },
  { id: 'rose', label: 'Rose', swatch: '#f43f5e' },
  { id: 'violet', label: 'Violet', swatch: '#8b5cf6' },
];

export function getNoteAccentHex(color: NoteColor | string | undefined): string | null {
  if (!color || color === 'default') return null;
  return NOTE_COLORS.find((c) => c.id === color)?.swatch || null;
}
