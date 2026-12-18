import type { EmailProvider } from "./email.provider.js";

import type {
  EmailOutboxRepository,
  ClaimedEmailOutboxItem,
} from "./email-outbox.repository.js";

import { InquiryEmailService } from "./inquiry-email.service.js";

interface EmailWorkerConfig {
  batchSize: number;
  pollIntervalMs: number;
  lockTimeoutMs: number;
  maxAttempts: number;
}

const DEFAULT_CONFIG: EmailWorkerConfig = {
  batchSize: 5,
  pollIntervalMs: 5000,
  lockTimeoutMs: 120000,
  maxAttempts: 5,
};

export class EmailWorkerService {
  private isRunning = false;

  private stopRequested = false;

  private workerPromise: Promise<void> | null = null;

  constructor(
    private readonly repository: EmailOutboxRepository,
    private readonly emailProvider: EmailProvider,
    private readonly inquiryEmailService: InquiryEmailService,
    private readonly config: EmailWorkerConfig = DEFAULT_CONFIG,
  ) {}

  // Start Email Worker
  start(): void {
    if (this.isRunning) return;

    this.stopRequested = false;
    this.isRunning = true;

    console.log("Email Worker started.");

    this.workerPromise = this.runLoop();
  }

  // Stop Email Worker Gracefully
  async stop(): Promise<void> {
    if (!this.isRunning) return;

    console.log("Stopping Email Worker...");

    this.stopRequested = true;

    await this.workerPromise;

    this.isRunning = false;
    this.workerPromise = null;

    console.log("Email Worker stopped.");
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
        console.error("Email Worker encountered an unexpected error.");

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
  private async processEmail(email: ClaimedEmailOutboxItem): Promise<void> {
    try {
      const outgoingEmail = this.inquiryEmailService.buildEmail({
        type: email.type,
        recipientEmail: email.recipientEmail,
        replyToEmail: email.replyToEmail,
        emailSubject: email.subject,
        inquiry: email.inquiry,
      });

      const result = await this.emailProvider.send(outgoingEmail);

      await this.repository.markSent({
        id: email.id,
        providerMessageId: result.messageId,
      });

      console.log(`Email processed successfully. Outbox ID: ${email.id}`);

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
        errorMessage: `Email delivery failed. ${errorCode}`,
        retryAt,
      });

      console.error("Email delivery failed.", {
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

    return "UNKNOWN_EMAIL_ERROR";
  }

  // Worker Delay
  private async delay(milliseconds: number): Promise<void> {
    await new Promise<void>((resolve) => {
      setTimeout(resolve, milliseconds);
    });
  }
}
