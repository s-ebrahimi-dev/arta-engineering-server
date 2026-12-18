import { prisma } from "../config/database.js";

import type {
  ContactInquiryRecord,
  ContactInquiryTrackingRecord,
  CreateContactInquiryRecord,
  CreateContactInquiryRepositoryResult,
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
}
