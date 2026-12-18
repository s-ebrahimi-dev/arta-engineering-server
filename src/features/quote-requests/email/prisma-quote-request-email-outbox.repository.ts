import { prisma } from "../../../config/database.js";

import type {
  QuoteRequestEmailOutboxRepository,
  ClaimedQuoteRequestEmailOutboxItem,
  MarkQuoteRequestEmailAsSentInput,
  MarkQuoteRequestEmailAsFailedInput,
} from "./quote-request-email-outbox.repository.js";

export class PrismaQuoteRequestEmailOutboxRepository implements QuoteRequestEmailOutboxRepository {
  // Claim Pending Emails
  async claimBatch(
    batchSize: number,
    lockTimeoutMs: number,
  ): Promise<ClaimedQuoteRequestEmailOutboxItem[]> {
    if (!Number.isInteger(batchSize) || batchSize < 1 || batchSize > 100) {
      throw new Error("Invalid email batch size.");
    }

    if (!Number.isInteger(lockTimeoutMs) || lockTimeoutMs < 1000) {
      throw new Error("Invalid email lock timeout.");
    }

    return prisma.$transaction(async (transaction) => {
      const claimedRecords = await transaction.$queryRaw<Array<{ id: string }>>`
        WITH candidates AS (
          SELECT id
          FROM quote_request_email_outbox
          WHERE
            (
              status = 'PENDING'::"EmailOutboxStatus"
              AND next_attempt_at <= NOW()
            )
            OR
            (
              status = 'PROCESSING'::"EmailOutboxStatus"
              AND locked_at IS NOT NULL
              AND locked_at <= NOW() - (
                ${lockTimeoutMs} * INTERVAL '1 millisecond'
              )
            )
          ORDER BY next_attempt_at ASC, created_at ASC
          LIMIT ${batchSize}
          FOR UPDATE SKIP LOCKED
        )
        UPDATE quote_request_email_outbox AS outbox
        SET
          status = 'PROCESSING'::"EmailOutboxStatus",
          locked_at = NOW(),
          attempts = outbox.attempts + 1
        FROM candidates
        WHERE outbox.id = candidates.id
        RETURNING outbox.id
      `;

      const claimedIds = claimedRecords.map((record) => record.id);

      if (claimedIds.length === 0) {
        return [];
      }

      const records = await transaction.quoteRequestEmailOutbox.findMany({
        where: {
          id: {
            in: claimedIds,
          },
        },

        select: {
          id: true,
          type: true,
          recipientEmail: true,
          replyToEmail: true,
          subject: true,
          attempts: true,

          quoteRequest: {
            select: {
              referenceCode: true,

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

              product: {
                select: {
                  slug: true,
                  category: true,
                },
              },

              attachments: {
                select: {
                  originalFilename: true,
                  storageKey: true,
                  mimeType: true,
                },
              },
            },
          },
        },
      });

      return records.map((record) => ({
        id: record.id,
        type: record.type,
        recipientEmail: record.recipientEmail,
        replyToEmail: record.replyToEmail,
        subject: record.subject,
        attempts: record.attempts,

        quoteRequest: {
          referenceCode: record.quoteRequest.referenceCode,

          firstName: record.quoteRequest.firstName,
          lastName: record.quoteRequest.lastName,
          email: record.quoteRequest.email,
          phone: record.quoteRequest.phone,
          companyName: record.quoteRequest.companyName,
          country: record.quoteRequest.country,
          jobTitle: record.quoteRequest.jobTitle,

          productSlug: record.quoteRequest.product.slug,
          productCategory: record.quoteRequest.product.category,

          quantity: record.quoteRequest.quantity,

          requestType: record.quoteRequest.requestType,
          technicalRequirements: record.quoteRequest.technicalRequirements,

          locale: record.quoteRequest.locale,

          attachments: record.quoteRequest.attachments,
        },
      }));
    });
  }

  // Mark Email as Sent
  async markSent(input: MarkQuoteRequestEmailAsSentInput): Promise<void> {
    const result = await prisma.quoteRequestEmailOutbox.updateMany({
      where: {
        id: input.id,
        status: "PROCESSING",
      },

      data: {
        status: "SENT",
        sentAt: new Date(),
        providerMessageId: input.providerMessageId,
        lockedAt: null,
        lastError: null,
      },
    });

    if (result.count !== 1) {
      throw new Error(`Could not mark email ${input.id} as sent.`);
    }
  }

  // Mark Email as Failed
  async markFailed(input: MarkQuoteRequestEmailAsFailedInput): Promise<void> {
    const result = await prisma.quoteRequestEmailOutbox.updateMany({
      where: {
        id: input.id,
        status: "PROCESSING",
      },

      data: {
        status: input.retryAt ? "PENDING" : "FAILED",
        nextAttemptAt: input.retryAt ?? undefined,
        lockedAt: null,
        lastError: input.errorMessage.slice(0, 2000),
      },
    });

    if (result.count !== 1) {
      throw new Error(`Could not update failed email ${input.id}.`);
    }
  }
}
