import mongoose, { Document, Schema, Types } from 'mongoose';

/** Visitor opened /contact/:username of linkOwner (sharer). */
export interface IContactLinkConnection extends Document {
  linkOwnerId: Types.ObjectId;
  visitorId: Types.ObjectId;
  /** When true, link owner has allowed this visitor in the global directory. */
  publishedToDirectory: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const contactLinkConnectionSchema = new Schema<IContactLinkConnection>(
  {
    linkOwnerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    visitorId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    publishedToDirectory: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

contactLinkConnectionSchema.index({ linkOwnerId: 1, visitorId: 1 }, { unique: true });
contactLinkConnectionSchema.index({ visitorId: 1 });

export const ContactLinkConnectionModel = mongoose.model<IContactLinkConnection>(
  'ContactLinkConnection',
  contactLinkConnectionSchema,
);