import mongoose from 'mongoose';

const NoteSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      default: 'Untitled',
    },
    content: {
      type: String,
      default: '',
    },
    ownerType: {
      type: String,
      enum: ['user', 'keyword'],
      default: 'user',
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
      index: true,
    },
    keywordHash: {
      type: String,
      required: false,
      index: true,
    },
    tags: {
      type: [String],
      default: [],
    },
    color: {
      type: String,
      default: 'default',
    },
    isPinned: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

NoteSchema.index({ ownerType: 1, keywordHash: 1, updatedAt: -1 });
NoteSchema.index({ userId: 1, updatedAt: -1 });

export default mongoose.models.Note || mongoose.model('Note', NoteSchema);
