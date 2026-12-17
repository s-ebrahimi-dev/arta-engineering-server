import { prisma } from "../config/database.js";

import type {
  ContactInquiryRecord,
  ContactInquiryTrackingRecord,
  CreateContactInquiryRecord,
} from "../features/contact-inquiries/types.js";

import type { ContactInquiryRepository } from "./contact-inquiry.repository.js";

export class PrismaContactInquiryRepository implements ContactInquiryRepository {
  // Create Contact Inquiry
  async create(
    input: CreateContactInquiryRecord,
  ): Promise<ContactInquiryRecord> {
    const { emails, ...inquiryData } = input;

    return prisma.contactInquiry.create({
      data: {
        ...inquiryData,

        // Initial Status History
        statusHistory: {
          create: {
            fromStatus: null,
            toStatus: "RECEIVED",
            source: "SYSTEM",
          },
        },

        // Initial Email Outbox Records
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
