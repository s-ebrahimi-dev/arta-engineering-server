import type {
  ContactInquiryEmailType,
  ContactInquiryLocale,
} from "../types.js";

// Claimed Email Outbox Item
export interface ClaimedEmailOutboxItem {
  id: string;
  type: ContactInquiryEmailType;

  recipientEmail: string;
  replyToEmail: string | null;
  subject: string;

  attempts: number;

  inquiry: {
    id: string;
    trackingCode: string;

    fullName: string;
    email: string;
    companyName: string | null;

    subject: string;
    message: string;
    locale: ContactInquiryLocale;

    adminActionNonce: string;
    adminActionExpiresAt: Date;
  };
}

// Mark Email as Sent Input
export interface MarkEmailAsSentInput {
  id: string;
  providerMessageId: string;
}

// Mark Email as Failed Input
export interface MarkEmailAsFailedInput {
  id: string;
  errorMessage: string;
  retryAt: Date | null;
}

// Email Outbox Repository Contract
export interface EmailOutboxRepository {
  claimBatch(
    batchSize: number,
    lockTimeoutMs: number,
  ): Promise<ClaimedEmailOutboxItem[]>;

  markSent(input: MarkEmailAsSentInput): Promise<void>;

  markFailed(input: MarkEmailAsFailedInput): Promise<void>;
}
