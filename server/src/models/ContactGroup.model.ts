import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IContactGroup extends Document {
  name: string;
  createdBy: Types.ObjectId;
  members: Types.ObjectId[];
  conversationId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const contactGroupSchema = new Schema<IContactGroup>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 64,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    members: [
      {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
    ],
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: 'Conversation',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret.__v;
        if (ret.createdBy != null) ret.createdBy = String(ret.createdBy);
        if (ret.conversationId != null) ret.conversationId = String(ret.conversationId);
        return ret;
      },
    },
  },
);

contactGroupSchema.index({ members: 1, updatedAt: -1 });

export const ContactGroupModel = mongoose.model<IContactGroup>(
  'ContactGroup',
  contactGroupSchema,
);
