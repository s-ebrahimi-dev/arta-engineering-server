import { prisma } from "../../../config/database.js";

import type {
  EmailOutboxRepository,
  ClaimedEmailOutboxItem,
  MarkEmailAsSentInput,
  MarkEmailAsFailedInput,
} from "./email-outbox.repository.js";

export class PrismaEmailOutboxRepository implements EmailOutboxRepository {
  // Claim Pending Emails
  async claimBatch(
    batchSize: number,
    lockTimeoutMs: number,
  ): Promise<ClaimedEmailOutboxItem[]> {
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
          FROM email_outbox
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
        UPDATE email_outbox AS outbox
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

      const records = await transaction.emailOutbox.findMany({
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

          contactInquiry: {
            select: {
              id: true,
              trackingCode: true,

              fullName: true,
              email: true,
              companyName: true,

              subject: true,
              message: true,
              locale: true,

              adminActionNonce: true,
              adminActionExpiresAt: true,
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

        inquiry: {
          id: record.contactInquiry.id,
          trackingCode: record.contactInquiry.trackingCode,

          fullName: record.contactInquiry.fullName,
          email: record.contactInquiry.email,
          companyName: record.contactInquiry.companyName,

          subject: record.contactInquiry.subject,
          message: record.contactInquiry.message,
          locale: record.contactInquiry.locale,

          adminActionNonce: record.contactInquiry.adminActionNonce,
          adminActionExpiresAt: record.contactInquiry.adminActionExpiresAt,
        },
      }));
    });
  }

  // Mark Email as Sent
  async markSent(input: MarkEmailAsSentInput): Promise<void> {
    const result = await prisma.emailOutbox.updateMany({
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
  async markFailed(input: MarkEmailAsFailedInput): Promise<void> {
    const result = await prisma.emailOutbox.updateMany({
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
