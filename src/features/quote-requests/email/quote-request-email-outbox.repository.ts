export type QuoteRequestEmailOutboxType =
  | "ADMIN_NOTIFICATION"
  | "CUSTOMER_CONFIRMATION";

export interface ClaimedQuoteRequestEmailOutboxItem {
  id: string;
  type: QuoteRequestEmailOutboxType;

  recipientEmail: string;
  replyToEmail: string | null;
  subject: string;

  attempts: number;

  quoteRequest: {
    referenceCode: string;

    firstName: string;
    lastName: string;
    email: string;
    phone: string | null;
    companyName: string | null;
    country: string | null;
    jobTitle: string | null;

    productSlug: string;
    productCategory:
      | "PUMPS"
      | "VALVES"
      | "INSTRUMENTATION"
      | "ELECTRICAL_EQUIPMENT";

    quantity: number | null;

    requestType:
      | "QUOTATION"
      | "TECHNICAL_CONSULTATION"
      | "PRODUCT_AVAILABILITY"
      | "OTHER";

    technicalRequirements: string | null;

    locale: "FA" | "EN";

    attachments: Array<{
      originalFilename: string;
      storageKey: string;
      mimeType: string;
    }>;
  };
}

export interface MarkQuoteRequestEmailAsSentInput {
  id: string;
  providerMessageId: string;
}

export interface MarkQuoteRequestEmailAsFailedInput {
  id: string;
  errorMessage: string;
  retryAt: Date | null;
}

export interface QuoteRequestEmailOutboxRepository {
  claimBatch(
    batchSize: number,
    lockTimeoutMs: number,
  ): Promise<ClaimedQuoteRequestEmailOutboxItem[]>;

  markSent(input: MarkQuoteRequestEmailAsSentInput): Promise<void>;

  markFailed(input: MarkQuoteRequestEmailAsFailedInput): Promise<void>;
}
