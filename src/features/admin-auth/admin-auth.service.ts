import { createHash, randomBytes } from "node:crypto";

import { AppError } from "../../utils/app-error.js";

import type { AdminAuthRepository } from "./admin-auth.repository.js";

import { verifyPassword } from "./password.service.js";

const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

const SESSION_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export interface AuthenticatedAdmin {
  id: string;
  email: string;
}

export interface AdminLoginResult {
  token: string;
  expiresAt: Date;
  admin: AuthenticatedAdmin;
}

export class AdminAuthService {
  constructor(private readonly repository: AdminAuthRepository) {}

  // Admin Login
  async login(email: string, password: string): Promise<AdminLoginResult> {
    const normalizedEmail = email.trim().toLowerCase();

    const admin = await this.repository.findUserByEmail(normalizedEmail);

    if (!admin || !(await verifyPassword(password, admin.passwordHash))) {
      throw new AppError(
        401,
        "INVALID_CREDENTIALS",
        "Invalid email or password.",
      );
    }

    // Generate a cryptographically secure session token.
    const token = randomBytes(32).toString("base64url");

    // Store only the SHA-256 hash in PostgreSQL.
    const tokenHash = this.hashToken(token);

    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

    await this.repository.createSession({
      adminUserId: admin.id,
      tokenHash,
      expiresAt,
    });

    return {
      token,
      expiresAt,
      admin: {
        id: admin.id,
        email: admin.email,
      },
    };
  }

  // Authenticate Admin Session
  async authenticate(token: string): Promise<AuthenticatedAdmin> {
    if (!SESSION_TOKEN_PATTERN.test(token)) {
      throw new AppError(401, "UNAUTHORIZED", "Authentication required.");
    }

    const tokenHash = this.hashToken(token);

    const session = await this.repository.findActiveSession(
      tokenHash,
      new Date(),
    );

    if (!session) {
      throw new AppError(
        401,
        "SESSION_INVALID",
        "Your session is invalid or has expired.",
      );
    }

    return session.adminUser;
  }

  // Admin Logout
  async logout(token: string): Promise<void> {
    if (!SESSION_TOKEN_PATTERN.test(token)) {
      return;
    }

    const tokenHash = this.hashToken(token);

    await this.repository.revokeSession(tokenHash, new Date());
  }

  // Hash Session Token
  private hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
  }
}
