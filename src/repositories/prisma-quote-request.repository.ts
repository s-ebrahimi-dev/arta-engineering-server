import { prisma } from "../config/database.js";

import type {
  CreateQuoteRequestRecord,
  QuoteRequestRepository,
} from "./quote-request.repository.js";

export class PrismaQuoteRequestRepository implements QuoteRequestRepository {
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
      },

      select: {
        id: true,
        referenceCode: true,
        status: true,
        createdAt: true,
      },
    });
  }
}
