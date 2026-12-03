import { IUser, UserModel } from '../models/User.model';
import { AppError } from '../utils/AppError';
import { signToken } from '../utils/jwt';
import { LoginInput, RegisterInput } from '../validators/auth.validator';

interface AuthResult {
  user: IUser;
  token: string;
}

export const registerUser = async (input: RegisterInput): Promise<AuthResult> => {
  const normalizedEmail = input.email.toLowerCase();
  const normalizedUsername = input.username.toLowerCase();

  const existing = await UserModel.findOne({
    $or: [{ email: normalizedEmail }, { username: normalizedUsername }],
  });

  if (existing) {
    if (existing.email === normalizedEmail) {
      throw new AppError('An account with this email already exists.', 409);
    }
    throw new AppError('This username is already taken.', 409);
  }

  const user = await UserModel.create({
    name: input.name,
    username: normalizedUsername,
    email: normalizedEmail,
    password: input.password,
    isOnline: true,
    lastSeen: new Date(),
    isDiscoverable: input.isDiscoverable !== false,
  });

  const token = signToken(user._id.toString());
  return { user, token };
};

export const loginUser = async (input: LoginInput): Promise<AuthResult> => {
  const user = await UserModel.findOne({ email: input.email.toLowerCase() }).select('+password');

  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  const isMatch = await user.comparePassword(input.password);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  user.isOnline = true;
  user.lastSeen = new Date();
  await user.save();

  const token = signToken(user._id.toString());
  return { user, token };
};

export const logoutUser = async (userId: string): Promise<void> => {
  await UserModel.findByIdAndUpdate(userId, {
    isOnline: false,
    lastSeen: new Date(),
  });
};

export const getCurrentUser = async (userId: string): Promise<IUser> => {
  const user = await UserModel.findById(userId);
  if (!user) {
    throw new AppError('User not found.', 404);
  }
  return user;
};
