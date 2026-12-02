import mongoose, { Document, Schema, Types } from 'mongoose';

export type MessageType = 'text' | 'image' | 'video' | 'file' | 'gif' | 'sticker';

export interface IMessageReplyTo {
  messageId: Types.ObjectId;
  senderId: Types.ObjectId;
  snippet: string;
  messageType?: MessageType;
}

export interface IMessage extends Document {
  conversationId: Types.ObjectId;
  senderId: Types.ObjectId;
  content: string;
  messageType: MessageType;
  fileName?: string;
  mimeType?: string;
  clientTempId?: string;
  replyTo?: IMessageReplyTo;
  deletedForEveryone: boolean;
  deliveredTo: Types.ObjectId[];
  readBy: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const messageSchema = new Schema<IMessage>(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true,
    },
    senderId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    content: {
      type: String,
      required: [true, 'Message content is required'],
      trim: true,
      maxlength: [4000, 'Message cannot exceed 4000 characters'],
    },
    messageType: {
      type: String,
      enum: ['text', 'image', 'video', 'file', 'gif', 'sticker'],
      default: 'text',
    },
    fileName: {
      type: String,
      trim: true,
      maxlength: 255,
    },
    mimeType: {
      type: String,
      trim: true,
      maxlength: 120,
    },
    replyTo: {
      messageId: { type: Schema.Types.ObjectId, ref: 'Message' },
      senderId: { type: Schema.Types.ObjectId, ref: 'User' },
      snippet: { type: String, trim: true, maxlength: 500 },
      messageType: {
        type: String,
        enum: ['text', 'image', 'video', 'file', 'gif', 'sticker'],
      },
    },
    deletedForEveryone: {
      type: Boolean,
      default: false,
    },
    clientTempId: {
      type: String,
      trim: true,
    },
    deliveredTo: [
      {
        type: Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    readBy: [
      {
        type: Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret.__v;
        return ret;
      },
    },
  },
);

messageSchema.index({ conversationId: 1, createdAt: -1 });
messageSchema.index(
  { conversationId: 1, senderId: 1, clientTempId: 1 },
  { unique: true, sparse: true },
);

export const MessageModel = mongoose.model<IMessage>('Message', messageSchema);
