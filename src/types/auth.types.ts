import type { UserRole } from "./express.js";

export interface SafeUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

export interface LoginUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthResult {
  token: string;
  user: LoginUser;
}

export interface UserAuthRow extends LoginUser {
  password: string;
}
