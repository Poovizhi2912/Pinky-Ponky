import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IMessageHide extends Document {
  userId: Types.ObjectId;
  messageId: Types.ObjectId;
  createdAt: Date;
}

const messageHideSchema = new Schema<IMessageHide>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    messageId: {
      type: Schema.Types.ObjectId,
      ref: 'Message',
      required: true,
      index: true,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

messageHideSchema.index({ userId: 1, messageId: 1 }, { unique: true });

export const MessageHideModel = mongoose.model<IMessageHide>('MessageHide', messageHideSchema);