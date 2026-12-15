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
      enum: ['user', 'keyword', 'temp'],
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
    ipHash: {
      type: String,
      required: false,
      index: true,
    },
    expiresAt: {
      type: Date,
      required: false,
    },
    tags: {
      type: [String],
      default: [],
    },
    color: {
      type: String,
      default: 'default',
    },
    group: {
      type: String,
      default: '',
      trim: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
    isPinned: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

NoteSchema.index({ ownerType: 1, keywordHash: 1, sortOrder: 1, updatedAt: -1 });
NoteSchema.index({ ownerType: 1, ipHash: 1, expiresAt: 1 });
NoteSchema.index({ userId: 1, sortOrder: 1, updatedAt: -1 });
// MongoDB TTL index automatically purges expired temporary IP notes
NoteSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.models.Note || mongoose.model('Note', NoteSchema);
