import mongoose from 'mongoose';
import { ContactLinkConnectionModel } from '../models/ContactLinkConnection.model';
import { UserModel } from '../models/User.model';
import { AppError } from '../utils/AppError';
import { getSocketServer } from '../sockets/io.registry';

const PUBLIC_USER_PROJECTION = 'name username profilePicture bio isOnline lastSeen';

type PopulatedUserStub = {
  _id: mongoose.Types.ObjectId;
  name: string;
  username: string;
  profilePicture?: string;
};

const isPopulatedUser = (
  value: mongoose.Types.ObjectId | PopulatedUserStub,
): value is PopulatedUserStub => {
  return !(value instanceof mongoose.Types.ObjectId);
};

export interface ContactLinkVisitorRow {
  visitorId: string;
  name: string;
  username: string;
  profilePicture?: string;
  publishedToDirectory: boolean;
  connectedAt: Date;
}

export interface DirectoryManagerInfo {
  _id: string;
  name: string;
  username: string;
}

const emitDirectoryChanged = (...userIds: string[]) => {
  const io = getSocketServer();
  if (!io) return;
  for (const userId of userIds) {
    io.to(`user:${userId}`).emit('directory_changed', {});
  }
};

export const recordContactLinkVisit = async (
  visitorUserId: string,
  linkOwnerUserId: string,
): Promise<void> => {
  if (visitorUserId === linkOwnerUserId) return;
  if (
    !mongoose.Types.ObjectId.isValid(visitorUserId) ||
    !mongoose.Types.ObjectId.isValid(linkOwnerUserId)
  ) {
    return;
  }

  const upsert = await ContactLinkConnectionModel.updateOne(
    { linkOwnerId: linkOwnerUserId, visitorId: visitorUserId },
    {
      $setOnInsert: {
        linkOwnerId: linkOwnerUserId,
        visitorId: visitorUserId,
        publishedToDirectory: false,
      },
    },
    { upsert: true },
  );

  if (upsert.upsertedCount > 0) {
    await UserModel.findByIdAndUpdate(visitorUserId, { isDiscoverable: false });
  }

  emitDirectoryChanged(linkOwnerUserId, visitorUserId);
};

export const isVisitorDirectoryManaged = async (visitorUserId: string): Promise<boolean> => {
  const exists = await ContactLinkConnectionModel.exists({ visitorId: visitorUserId });
  return Boolean(exists);
};

export const getDirectoryManagerForVisitor = async (
  visitorUserId: string,
): Promise<DirectoryManagerInfo | null> => {
  const row = await ContactLinkConnectionModel.findOne({ visitorId: visitorUserId })
    .sort({ createdAt: 1 })
    .populate('linkOwnerId', 'name username');

  const owner = row?.linkOwnerId;
  if (!owner || !isPopulatedUser(owner)) {
    return null;
  }

  return {
    _id: owner._id.toString(),
    name: owner.name,
    username: owner.username,
  };
};

export const listContactLinkVisitors = async (linkOwnerUserId: string): Promise<ContactLinkVisitorRow[]> => {
  const rows = await ContactLinkConnectionModel.find({ linkOwnerId: linkOwnerUserId })
    .sort({ createdAt: -1 })
    .populate('visitorId', PUBLIC_USER_PROJECTION);

  const result: ContactLinkVisitorRow[] = [];
  for (const row of rows) {
    const visitor = row.visitorId;
    if (!visitor || !isPopulatedUser(visitor)) continue;
    result.push({
      visitorId: visitor._id.toString(),
      name: visitor.name,
      username: visitor.username,
      profilePicture: visitor.profilePicture,
      publishedToDirectory: row.publishedToDirectory === true,
      connectedAt: row.createdAt,
    });
  }
  return result;
};

export const setVisitorPublishedByOwner = async (
  linkOwnerUserId: string,
  visitorUserId: string,
  published: boolean,
): Promise<void> => {
  if (!mongoose.Types.ObjectId.isValid(visitorUserId)) {
    throw new AppError('Invalid visitor.', 400);
  }

  const updated = await ContactLinkConnectionModel.findOneAndUpdate(
    { linkOwnerId: linkOwnerUserId, visitorId: visitorUserId },
    { publishedToDirectory: published },
    { new: true },
  );

  if (!updated) {
    throw new AppError('This person has not connected through your contact link.', 404);
  }

  const stillPublished = await ContactLinkConnectionModel.exists({
    visitorId: visitorUserId,
    publishedToDirectory: true,
  });
  await UserModel.findByIdAndUpdate(visitorUserId, { isDiscoverable: Boolean(stillPublished) });

  emitDirectoryChanged(linkOwnerUserId, visitorUserId);
  const io = getSocketServer();
  io?.emit('directory_changed', {});
};

/** Users who may appear in directory/search while still private (contact-link connection). */
export const getContactLinkDirectoryUserIds = async (currentUserId: string): Promise<string[]> => {
  const ownerId = new mongoose.Types.ObjectId(currentUserId);

  const [asOwner, asVisitor] = await Promise.all([
    ContactLinkConnectionModel.find({ linkOwnerId: ownerId }).select('visitorId').lean(),
    ContactLinkConnectionModel.find({ visitorId: ownerId }).select('linkOwnerId').lean(),
  ]);

  const ids = new Set<string>();
  for (const row of asOwner) {
    ids.add(row.visitorId.toString());
  }
  for (const row of asVisitor) {
    ids.add(row.linkOwnerId.toString());
  }
  return [...ids];
};