import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IConversation extends Document {
  participants: Types.ObjectId[];
  participantKey?: string;
  type: 'direct' | 'group';
  name?: string;
  groupId?: Types.ObjectId;
  isGroup: boolean;
  groupName?: string;
  groupAvatar?: string;
  groupAdmin?: Types.ObjectId;
  lastMessage?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const conversationSchema = new Schema<IConversation>(
  {
    participants: [
      {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
    ],
    participantKey: {
      type: String,
      unique: true,
      sparse: true,
    },
    type: {
      type: String,
      enum: ['direct', 'group'],
      default: 'direct',
    },
    name: {
      type: String,
      trim: true,
    },
    isGroup: {
      type: Boolean,
      default: false,
    },
    groupName: {
      type: String,
      trim: true,
      maxlength: [80, 'Group name cannot exceed 80 characters'],
    },
    groupAvatar: {
      type: String,
      default: '',
    },
    groupAdmin: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    groupId: {
      type: Schema.Types.ObjectId,
      ref: 'ContactGroup',
    },
    lastMessage: {
      type: Schema.Types.ObjectId,
      ref: 'Message',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret.__v;
        if (ret.groupId != null) ret.groupId = String(ret.groupId);
        return ret;
      },
    },
  },
);

conversationSchema.index({ participants: 1, updatedAt: -1 });

export const buildParticipantKey = (userIdA: string, userIdB: string): string => {
  return [userIdA, userIdB].sort().join(':');
};

export const ConversationModel = mongoose.model<IConversation>(
  'Conversation',
  conversationSchema,
);
