import type { EmailProvider } from "../../contact-inquiries/email/email.provider.js";

import type {
  QuoteRequestEmailOutboxRepository,
  ClaimedQuoteRequestEmailOutboxItem,
} from "./quote-request-email-outbox.repository.js";

import { QuoteRequestEmailService } from "./quote-request-email.service.js";

import type { QuoteAttachmentStorage } from "../../quote-attachments/quote-attachment.storage.js";

interface QuoteRequestEmailWorkerConfig {
  batchSize: number;
  pollIntervalMs: number;
  lockTimeoutMs: number;
  maxAttempts: number;
}

const DEFAULT_CONFIG: QuoteRequestEmailWorkerConfig = {
  batchSize: 5,
  pollIntervalMs: 5000,
  lockTimeoutMs: 120000,
  maxAttempts: 5,
};

export class QuoteRequestEmailWorkerService {
  private isRunning = false;

  private stopRequested = false;

  private workerPromise: Promise<void> | null = null;

  constructor(
    private readonly repository: QuoteRequestEmailOutboxRepository,
    private readonly emailProvider: EmailProvider,
    private readonly quoteRequestEmailService: QuoteRequestEmailService,
    private readonly quoteAttachmentStorage: QuoteAttachmentStorage,
    private readonly config: QuoteRequestEmailWorkerConfig = DEFAULT_CONFIG,
  ) {}

  // Start Quote Request Email Worker
  start(): void {
    if (this.isRunning) return;

    this.stopRequested = false;
    this.isRunning = true;

    console.log("Quote Request Email Worker started.");

    this.workerPromise = this.runLoop();
  }

  // Stop Worker Gracefully
  async stop(): Promise<void> {
    if (!this.isRunning) return;

    console.log("Stopping Quote Request Email Worker...");

    this.stopRequested = true;

    await this.workerPromise;

    this.isRunning = false;
    this.workerPromise = null;

    console.log("Quote Request Email Worker stopped.");
  }

  // Main Worker Loop
  private async runLoop(): Promise<void> {
    while (!this.stopRequested) {
      try {
        const processedCount = await this.processBatch();

        if (processedCount === 0) {
          await this.delay(this.config.pollIntervalMs);
        }
      } catch {
        console.error(
          "Quote Request Email Worker encountered an unexpected error.",
        );

        await this.delay(this.config.pollIntervalMs);
      }
    }
  }

  // Process Email Batch
  private async processBatch(): Promise<number> {
    const emails = await this.repository.claimBatch(
      this.config.batchSize,
      this.config.lockTimeoutMs,
    );

    for (const email of emails) {
      await this.processEmail(email);
    }

    return emails.length;
  }

  // Process Individual Email
  private async processEmail(
    email: ClaimedQuoteRequestEmailOutboxItem,
  ): Promise<void> {
    try {
      const outgoingEmail = this.quoteRequestEmailService.buildEmail({
        type: email.type,
        recipientEmail: email.recipientEmail,
        replyToEmail: email.replyToEmail,
        emailSubject: email.subject,
        quoteRequest: email.quoteRequest,
      });

      // Attach PDF files to admin notification emails.
      const attachments =
        email.type === "ADMIN_NOTIFICATION"
          ? await Promise.all(
              email.quoteRequest.attachments.map(async (attachment) => {
                if (attachment.mimeType !== "application/pdf") {
                  throw new Error("INVALID_ATTACHMENT_TYPE");
                }

                const content = await this.quoteAttachmentStorage.read(
                  attachment.storageKey,
                );

                if (
                  content.length < 5 ||
                  !content.subarray(0, 5).equals(Buffer.from("%PDF-"))
                ) {
                  throw new Error("INVALID_ATTACHMENT_CONTENT");
                }

                const filename = attachment.originalFilename
                  .replace(/[\\/\u0000-\u001f\u007f]/g, "_")
                  .replace(/["<>]/g, "_")
                  .trim();

                return {
                  filename: filename || "quote-attachment.pdf",
                  content,
                  contentType: attachment.mimeType,
                };
              }),
            )
          : [];

      const emailWithAttachments = {
        ...outgoingEmail,
        ...(attachments.length > 0 ? { attachments } : {}),
      };

      const result = await this.emailProvider.send(emailWithAttachments);

      await this.repository.markSent({
        id: email.id,
        providerMessageId: result.messageId,
      });

      console.log(
        `Quote Request email processed successfully. Outbox ID: ${email.id}`,
      );

      if (result.previewUrl) {
        console.log("Ethereal email preview:");
        console.log(result.previewUrl);
      }
    } catch (error) {
      const errorCode = this.getSafeErrorCode(error);

      const retryAt =
        email.attempts >= this.config.maxAttempts
          ? null
          : new Date(Date.now() + this.calculateRetryDelay(email.attempts));

      await this.repository.markFailed({
        id: email.id,
        errorMessage: `Quote Request email delivery failed. ${errorCode}`,
        retryAt,
      });

      console.error("Quote Request email delivery failed.", {
        outboxId: email.id,
        attempt: email.attempts,
        willRetry: retryAt !== null,
        errorCode,
      });
    }
  }

  // Exponential Retry Delay
  private calculateRetryDelay(attempt: number): number {
    const baseDelay = 60 * 1000;

    const maximumDelay = 60 * 60 * 1000;

    return Math.min(baseDelay * 2 ** (attempt - 1), maximumDelay);
  }

  // Extract Safe Error Code
  private getSafeErrorCode(error: unknown): string {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      typeof error.code === "string"
    ) {
      return error.code.slice(0, 100);
    }

    if (error instanceof Error) {
      return error.message.slice(0, 100);
    }

    return "UNKNOWN_EMAIL_ERROR";
  }

  // Worker Delay
  private async delay(milliseconds: number): Promise<void> {
    await new Promise<void>((resolve) => {
      setTimeout(resolve, milliseconds);
    });
  }
}
