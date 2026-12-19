import { prisma } from "../config/database.js";

import type {
  CreateQuoteRequestRecord,
  QuoteRequestRepository,
  QuoteRequestAdminListInput,
  QuoteRequestAdminListItem,
  QuoteRequestAdminListResult,
  QuoteRequestAdminDetail,
  UpdateQuoteRequestStatusInput,
  QuoteRequestAdminAttachment,
  QuoteRequestAdminStats,
  QuoteRequestStatus,
} from "./quote-request.repository.js";

export class PrismaQuoteRequestRepository implements QuoteRequestRepository {
  // Create Quote Request
  async create(input: CreateQuoteRequestRecord) {
    return prisma.quoteRequest.create({
      data: {
        referenceCode: input.referenceCode,

        firstName: input.firstName,
        lastName: input.lastName,
        email: input.email,
        phone: input.phone,
        companyName: input.companyName,
        country: input.country,
        jobTitle: input.jobTitle,

        productId: input.productId,
        quantity: input.quantity,

        requestType: input.requestType,
        technicalRequirements: input.technicalRequirements,

        locale: input.locale,

        attachments: {
          create: input.attachments,
        },

        emailOutbox: {
          create: input.emails.map((email) => ({
            ...email,
            status: "PENDING",
          })),
        },

        statusHistory: {
          create: {
            fromStatus: null,
            toStatus: "NEW",
            source: "SYSTEM",
          },
        },
      },

      select: {
        id: true,
        referenceCode: true,
        status: true,
        createdAt: true,
      },
    });
  }

  // Find Quote Requests for Admin
  async findManyForAdmin(
    input: QuoteRequestAdminListInput,
  ): Promise<QuoteRequestAdminListResult> {
    const search = input.search?.trim();

    const where = {
      ...(input.status ? { status: input.status } : {}),

      ...(search
        ? {
            OR: [
              {
                referenceCode: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
              {
                firstName: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
              {
                lastName: {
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
            ],
          }
        : {}),
    };

    const [records, total] = await prisma.$transaction([
      prisma.quoteRequest.findMany({
        where,

        skip: input.skip,
        take: input.take,

        orderBy: {
          createdAt: "desc",
        },

        select: {
          id: true,
          referenceCode: true,
          status: true,

          firstName: true,
          lastName: true,
          email: true,
          companyName: true,

          quantity: true,
          requestType: true,
          locale: true,

          createdAt: true,
          updatedAt: true,

          product: {
            select: {
              slug: true,
              category: true,
            },
          },
        },
      }),

      prisma.quoteRequest.count({
        where,
      }),
    ]);

    const items: QuoteRequestAdminListItem[] = records.map((record) => ({
      id: record.id,
      referenceCode: record.referenceCode,
      status: record.status,

      firstName: record.firstName,
      lastName: record.lastName,
      email: record.email,
      companyName: record.companyName,

      productSlug: record.product.slug,
      productCategory: record.product.category,

      quantity: record.quantity,
      requestType: record.requestType,
      locale: record.locale,

      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    }));

    return {
      items,
      total,
    };
  }
  // Get Quote Request Statistics for Admin Dashboard
  async getAdminStats(): Promise<QuoteRequestAdminStats> {
    const groupedCounts = await prisma.quoteRequest.groupBy({
      by: ["status"],
      _count: {
        _all: true,
      },
    });

    const counts: Record<QuoteRequestStatus, number> = {
      NEW: 0,
      UNDER_REVIEW: 0,
      QUOTED: 0,
      CLOSED: 0,
    };

    for (const group of groupedCounts) {
      counts[group.status] = group._count._all;
    }

    return {
      total: Object.values(counts).reduce((sum, count) => sum + count, 0),

      new: counts.NEW,
      underReview: counts.UNDER_REVIEW,
      quoted: counts.QUOTED,
      closed: counts.CLOSED,
    };
  }
  // Find Quote Request Details for Admin
  async findByIdForAdmin(id: string): Promise<QuoteRequestAdminDetail | null> {
    const record = await prisma.quoteRequest.findUnique({
      where: {
        id,
      },

      select: {
        id: true,
        referenceCode: true,
        status: true,

        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        companyName: true,
        country: true,
        jobTitle: true,

        quantity: true,
        requestType: true,
        technicalRequirements: true,
        locale: true,

        createdAt: true,
        updatedAt: true,

        product: {
          select: {
            slug: true,
            category: true,
          },
        },

        attachments: {
          orderBy: {
            createdAt: "asc",
          },

          select: {
            id: true,
            originalFilename: true,
            storageKey: true,
            mimeType: true,
            fileSize: true,
            createdAt: true,
          },
        },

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
      referenceCode: record.referenceCode,
      status: record.status,

      firstName: record.firstName,
      lastName: record.lastName,
      email: record.email,
      phone: record.phone,
      companyName: record.companyName,
      country: record.country,
      jobTitle: record.jobTitle,

      productSlug: record.product.slug,
      productCategory: record.product.category,

      quantity: record.quantity,
      requestType: record.requestType,
      technicalRequirements: record.technicalRequirements,
      locale: record.locale,

      createdAt: record.createdAt,
      updatedAt: record.updatedAt,

      attachments: record.attachments,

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

  // Update Quote Request Status for Admin
  async updateStatusForAdmin(input: UpdateQuoteRequestStatusInput) {
    return prisma.$transaction(async (transaction) => {
      // Update only if the status has not changed since it was read.
      const result = await transaction.quoteRequest.updateMany({
        where: {
          id: input.id,
          status: input.expectedStatus,
        },

        data: {
          status: input.toStatus,
        },
      });

      // Prevent concurrent updates from creating incorrect history.
      if (result.count !== 1) {
        return null;
      }

      // Record the status change.
      await transaction.quoteRequestStatusEvent.create({
        data: {
          quoteRequestId: input.id,
          fromStatus: input.expectedStatus,
          toStatus: input.toStatus,
          source: "ADMIN_DASHBOARD",
          adminUserId: input.adminUserId,
        },
      });

      // Return updated request.
      return transaction.quoteRequest.findUnique({
        where: {
          id: input.id,
        },

        select: {
          id: true,
          referenceCode: true,
          status: true,
          createdAt: true,
        },
      });
    });
  }
  // Find Attachment for Admin
  async findAttachmentForAdmin(
    quoteRequestId: string,
    attachmentId: string,
  ): Promise<QuoteRequestAdminAttachment | null> {
    return prisma.quoteRequestAttachment.findFirst({
      where: {
        id: attachmentId,
        quoteRequestId,
      },

      select: {
        id: true,
        originalFilename: true,
        storageKey: true,
        mimeType: true,
        fileSize: true,
      },
    });
  }
}
