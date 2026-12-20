import { prisma } from "../config/database.js";

import type {
  ContactInquiryAdminActionRecord,
  ContactInquiryAdminDetail,
  ContactInquiryAdminListInput,
  ContactInquiryAdminListItem,
  ContactInquiryAdminListResult,
  ContactInquiryAdminStats,
  ContactInquiryAdminStatusUpdateRecord,
  ContactInquiryStatus,
  ContactInquiryTrackingRecord,
  CreateContactInquiryRecord,
  CreateContactInquiryRepositoryResult,
  UpdateContactInquiryStatusForAdminInput,
  UpdateContactInquiryStatusFromAdminActionInput,
  UpdateContactInquiryStatusFromAdminActionResult,
} from "../features/contact-inquiries/types.js";

import type { ContactInquiryRepository } from "./contact-inquiry.repository.js";

// Check Prisma Unique Constraint Error
function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}

export class PrismaContactInquiryRepository implements ContactInquiryRepository {
  // Create Contact Inquiry with Idempotency
  async create(
    input: CreateContactInquiryRecord,
  ): Promise<CreateContactInquiryRepositoryResult> {
    const { emails, ...inquiryData } = input;

    try {
      const inquiry = await prisma.contactInquiry.create({
        data: {
          ...inquiryData,

          statusHistory: {
            create: {
              fromStatus: null,
              toStatus: "RECEIVED",
              source: "SYSTEM",
            },
          },

          emailOutbox: {
            create: emails.map((email) => ({
              ...email,
              status: "PENDING",
            })),
          },
        },

        select: {
          id: true,
          trackingCode: true,
          status: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      return {
        outcome: "created",
        record: inquiry,
      };
    } catch (error) {
      if (!isUniqueConstraintError(error)) {
        throw error;
      }

      // Find the existing request using its idempotency key.
      const existingInquiry = await prisma.contactInquiry.findUnique({
        where: {
          idempotencyKey: input.idempotencyKey,
        },

        select: {
          id: true,
          trackingCode: true,
          requestHash: true,
          status: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      // The unique violation may have involved another field.
      if (!existingInquiry) {
        throw error;
      }

      // Same key, different request content.
      if (existingInquiry.requestHash !== input.requestHash) {
        return {
          outcome: "conflict",
        };
      }

      // Same key and same request content.
      return {
        outcome: "replayed",
        record: {
          id: existingInquiry.id,
          trackingCode: existingInquiry.trackingCode,
          status: existingInquiry.status,
          createdAt: existingInquiry.createdAt,
          updatedAt: existingInquiry.updatedAt,
        },
      };
    }
  }

  // Find Contact Inquiry for Customer Tracking
  async findForTracking(input: {
    trackingCode: string;
    email: string;
  }): Promise<ContactInquiryTrackingRecord | null> {
    const inquiry = await prisma.contactInquiry.findFirst({
      where: {
        trackingCode: input.trackingCode,
        email: input.email,
      },

      select: {
        trackingCode: true,
        status: true,
        createdAt: true,
        updatedAt: true,

        statusHistory: {
          orderBy: {
            createdAt: "asc",
          },

          select: {
            toStatus: true,
            createdAt: true,
          },
        },
      },
    });

    if (!inquiry) {
      return null;
    }

    return {
      trackingCode: inquiry.trackingCode,
      status: inquiry.status,
      createdAt: inquiry.createdAt,
      updatedAt: inquiry.updatedAt,

      statusHistory: inquiry.statusHistory.map((event) => ({
        status: event.toStatus,
        createdAt: event.createdAt,
      })),
    };
  }

  // Find Contact Inquiry for Admin Action
  async findForAdminAction(
    trackingCode: string,
  ): Promise<ContactInquiryAdminActionRecord | null> {
    const inquiry = await prisma.contactInquiry.findUnique({
      where: {
        trackingCode,
      },

      select: {
        id: true,
        trackingCode: true,
        status: true,
        adminActionNonce: true,
        adminActionExpiresAt: true,
        fullName: true,
        email: true,
        companyName: true,
        subject: true,
        locale: true,
      },
    });

    return inquiry;
  }

  // Update Contact Inquiry Status using Admin Action Token
  async updateStatusFromAdminAction(
    input: UpdateContactInquiryStatusFromAdminActionInput,
  ): Promise<UpdateContactInquiryStatusFromAdminActionResult> {
    return prisma.$transaction(async (transaction) => {
      // Consume the current admin action token atomically.
      const updateResult = await transaction.contactInquiry.updateMany({
        where: {
          id: input.id,
          status: input.expectedStatus,
          adminActionNonce: input.expectedAdminActionNonce,

          adminActionExpiresAt: {
            equals: input.expectedAdminActionExpiresAt,
            gt: input.now,
          },
        },

        data: {
          status: input.newStatus,
          adminActionNonce: input.newAdminActionNonce,
          adminActionExpiresAt: input.newAdminActionExpiresAt,
        },
      });

      // The token may already have been consumed or expired.
      if (updateResult.count !== 1) {
        return "stale";
      }

      // Record the status transition.
      await transaction.contactInquiryStatusEvent.create({
        data: {
          contactInquiryId: input.id,
          fromStatus: input.expectedStatus,
          toStatus: input.newStatus,
          source: "ADMIN_EMAIL_LINK",
        },
      });

      // Queue the next admin notification when required.
      if (input.nextAdminEmail) {
        await transaction.emailOutbox.create({
          data: {
            contactInquiryId: input.id,
            ...input.nextAdminEmail,
            status: "PENDING",
          },
        });
      }

      return "updated";
    });
  }
  // Find Contact Inquiries for Admin
  async findManyForAdmin(
    input: ContactInquiryAdminListInput,
  ): Promise<ContactInquiryAdminListResult> {
    const search = input.search?.trim();

    const where = {
      ...(input.status ? { status: input.status } : {}),

      ...(search
        ? {
            OR: [
              {
                trackingCode: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
              {
                fullName: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
              {
                email: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
              {
                companyName: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
              {
                subject: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
            ],
          }
        : {}),
    };

    const [records, total] = await prisma.$transaction([
      prisma.contactInquiry.findMany({
        where,

        skip: input.skip,
        take: input.take,

        orderBy: {
          createdAt: "desc",
        },

        select: {
          id: true,
          trackingCode: true,
          status: true,

          fullName: true,
          email: true,
          companyName: true,
          subject: true,

          locale: true,

          createdAt: true,
          updatedAt: true,
        },
      }),

      prisma.contactInquiry.count({
        where,
      }),
    ]);

    const items: ContactInquiryAdminListItem[] = records.map((record) => ({
      id: record.id,
      trackingCode: record.trackingCode,
      status: record.status,

      fullName: record.fullName,
      email: record.email,
      companyName: record.companyName,

      subject: record.subject,
      locale: record.locale,

      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    }));

    return {
      items,
      total,
    };
  }
  // Find Contact Inquiry Details for Admin
  async findByIdForAdmin(
    id: string,
  ): Promise<ContactInquiryAdminDetail | null> {
    const record = await prisma.contactInquiry.findUnique({
      where: {
        id,
      },

      select: {
        id: true,
        trackingCode: true,
        status: true,

        fullName: true,
        email: true,
        companyName: true,

        subject: true,
        message: true,

        locale: true,

        createdAt: true,
        updatedAt: true,

        statusHistory: {
          orderBy: {
            createdAt: "asc",
          },

          select: {
            id: true,
            fromStatus: true,
            toStatus: true,
            source: true,
            createdAt: true,

            adminUser: {
              select: {
                email: true,
              },
            },
          },
        },
      },
    });

    if (!record) {
      return null;
    }

    return {
      id: record.id,
      trackingCode: record.trackingCode,
      status: record.status,

      fullName: record.fullName,
      email: record.email,
      companyName: record.companyName,

      subject: record.subject,
      message: record.message,

      locale: record.locale,

      createdAt: record.createdAt,
      updatedAt: record.updatedAt,

      statusHistory: record.statusHistory.map((event) => ({
        id: event.id,
        fromStatus: event.fromStatus,
        toStatus: event.toStatus,
        source: event.source,
        createdAt: event.createdAt,
        adminEmail: event.adminUser?.email ?? null,
      })),
    };
  }
  // Get Contact Inquiry Statistics for Admin Dashboard
  async getAdminStats(): Promise<ContactInquiryAdminStats> {
    const groupedCounts = await prisma.contactInquiry.groupBy({
      by: ["status"],

      _count: {
        _all: true,
      },
    });

    const counts: Record<ContactInquiryStatus, number> = {
      RECEIVED: 0,
      UNDER_REVIEW: 0,
      REPLIED: 0,
      CLOSED: 0,
    };

    for (const group of groupedCounts) {
      counts[group.status] = group._count._all;
    }

    return {
      total: Object.values(counts).reduce((sum, count) => sum + count, 0),

      received: counts.RECEIVED,
      underReview: counts.UNDER_REVIEW,
      replied: counts.REPLIED,
      closed: counts.CLOSED,
    };
  }
    // Update Contact Inquiry Status for Admin
  async updateStatusForAdmin(
    input: UpdateContactInquiryStatusForAdminInput,
  ): Promise<ContactInquiryAdminStatusUpdateRecord | null> {
    return prisma.$transaction(async (transaction) => {
      // Update only if the status has not changed since it was read.
      const result = await transaction.contactInquiry.updateMany({
        where: {
          id: input.id,
          status: input.expectedStatus,
        },

        data: {
          status: input.toStatus,
          adminActionNonce: input.newAdminActionNonce,
          adminActionExpiresAt: input.newAdminActionExpiresAt,
        },
      });

      // Prevent concurrent updates from creating incorrect history.
      if (result.count !== 1) {
        return null;
      }

      // Record the status change.
      await transaction.contactInquiryStatusEvent.create({
        data: {
          contactInquiryId: input.id,
          fromStatus: input.expectedStatus,
          toStatus: input.toStatus,
          source: "ADMIN_DASHBOARD",
          adminUserId: input.adminUserId,
        },
      });

      // Return updated inquiry.
      return transaction.contactInquiry.findUnique({
        where: {
          id: input.id,
        },

        select: {
          id: true,
          trackingCode: true,
          status: true,
          updatedAt: true,
        },
      });
    });
  }
}
