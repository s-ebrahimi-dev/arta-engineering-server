export interface AdminUserRecord {
  id: string;
  email: string;
  passwordHash: string;
}

export interface CreateAdminSessionInput {
  adminUserId: string;
  tokenHash: string;
  expiresAt: Date;
}

export interface AdminSessionRecord {
  adminUser: {
    id: string;
    email: string;
  };
}

export interface AdminAuthRepository {
  findUserByEmail(email: string): Promise<AdminUserRecord | null>;

  createSession(input: CreateAdminSessionInput): Promise<void>;

  findActiveSession(
    tokenHash: string,
    now: Date,
  ): Promise<AdminSessionRecord | null>;

  revokeSession(tokenHash: string, revokedAt: Date): Promise<void>;
}
