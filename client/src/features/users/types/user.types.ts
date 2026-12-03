export interface User {
  _id: string;
  name: string;
  username: string;
  email?: string;
  profilePicture?: string;
  bio?: string;
  isOnline: boolean;
  lastSeen: string;
  /** Directory visibility; contact link works regardless */
  isDiscoverable?: boolean;
}