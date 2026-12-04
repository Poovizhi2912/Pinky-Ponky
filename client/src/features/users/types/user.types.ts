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
  /** Set when this user joined via someone else's contact link */
  directoryManagedByLinkOwner?: {
    _id: string;
    name: string;
    username: string;
  };
}

export interface ContactLinkVisitor {
  visitorId: string;
  name: string;
  username: string;
  profilePicture?: string;
  publishedToDirectory: boolean;
  connectedAt: string;
}