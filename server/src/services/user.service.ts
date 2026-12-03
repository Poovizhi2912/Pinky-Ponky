import { IUser, UserModel } from '../models/User.model';
import { AppError } from '../utils/AppError';
import { UpdateProfileInput } from '../validators/user.validator';

export interface PublicUserProfile {
  _id: string;
  name: string;
  username: string;
  profilePicture?: string;
  bio?: string;
  isOnline: boolean;
  lastSeen: Date;
}

const PUBLIC_USER_PROJECTION = 'name username profilePicture bio isOnline lastSeen';

export const listUsers = async (
  currentUserId: string,
  searchQuery?: string,
): Promise<IUser[]> => {
  const filter: Record<string, unknown> = {
    _id: { $ne: currentUserId },
    isDiscoverable: { $ne: false },
  };

  if (searchQuery && searchQuery.trim().length > 0) {
    const escaped = searchQuery.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ name: regex }, { username: regex }];
  }

  return UserModel.find(filter)
    .select(PUBLIC_USER_PROJECTION)
    .sort({ isOnline: -1, name: 1 })
    .limit(50);
};

export const getPublicUserByUsername = async (
  username: string,
): Promise<PublicUserProfile> => {
  const normalized = username.trim().toLowerCase();
  const user = await UserModel.findOne({ username: normalized }).select(PUBLIC_USER_PROJECTION);

  if (!user) {
    throw new AppError('User not found.', 404);
  }

  return {
    _id: user._id.toString(),
    name: user.name,
    username: user.username,
    profilePicture: user.profilePicture,
    bio: user.bio,
    isOnline: user.isOnline,
    lastSeen: user.lastSeen,
  };
};

export const updateProfile = async (
  userId: string,
  input: UpdateProfileInput,
): Promise<IUser> => {
  if (input.username) {
    const existing = await UserModel.findOne({
      username: input.username.toLowerCase(),
      _id: { $ne: userId },
    });
    if (existing) {
      throw new AppError('This username is already taken.', 409);
    }
  }

  const updateFields: Record<string, unknown> = {};
  if (input.name !== undefined) updateFields.name = input.name;
  if (input.username !== undefined) updateFields.username = input.username.toLowerCase();
  if (input.bio !== undefined) updateFields.bio = input.bio;
  if (input.profilePicture !== undefined) updateFields.profilePicture = input.profilePicture;
  if (input.isDiscoverable !== undefined) updateFields.isDiscoverable = input.isDiscoverable;

  const updated = await UserModel.findByIdAndUpdate(userId, updateFields, {
    new: true,
    runValidators: true,
  });

  if (!updated) {
    throw new AppError('User not found.', 404);
  }

  return updated;
};
