import { prisma } from "../../config/database.js";

import type {
  AdminAuthRepository,
  AdminUserRecord,
  AdminSessionRecord,
  CreateAdminSessionInput,
} from "./admin-auth.repository.js";

export class PrismaAdminAuthRepository implements AdminAuthRepository {
  // Find Admin by Email
  async findUserByEmail(email: string): Promise<AdminUserRecord | null> {
    return prisma.adminUser.findUnique({
      where: {
        email,
      },

      select: {
        id: true,
        email: true,
        passwordHash: true,
      },
    });
  }

  // Create Admin Session
  async createSession(input: CreateAdminSessionInput): Promise<void> {
    await prisma.adminSession.create({
      data: {
        adminUserId: input.adminUserId,
        tokenHash: input.tokenHash,
        expiresAt: input.expiresAt,
      },
    });
  }

  // Find Active Session
  async findActiveSession(
    tokenHash: string,
    now: Date,
  ): Promise<AdminSessionRecord | null> {
    const session = await prisma.adminSession.findFirst({
      where: {
        tokenHash,
        revokedAt: null,
        expiresAt: {
          gt: now,
        },
      },

      select: {
        adminUser: {
          select: {
            id: true,
            email: true,
          },
        },
      },
    });

    return session;
  }

  // Revoke Admin Session
  async revokeSession(tokenHash: string, revokedAt: Date): Promise<void> {
    await prisma.adminSession.updateMany({
      where: {
        tokenHash,
        revokedAt: null,
      },

      data: {
        revokedAt,
      },
    });
  }
}
