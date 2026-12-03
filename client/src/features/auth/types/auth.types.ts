export interface RegisterPayload {
  name: string;
  username: string;
  email: string;
  password: string;
  isDiscoverable?: boolean;
}

export interface LoginPayload {
  email: string;
  password: string;
}