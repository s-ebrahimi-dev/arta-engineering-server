import type { EmailProvider } from "../../contact-inquiries/email/email.provider.js";

import { LocalQuoteAttachmentStorage } from "../../quote-attachments/local-quote-attachment.storage.js";

import { PrismaQuoteRequestEmailOutboxRepository } from "./prisma-quote-request-email-outbox.repository.js";

import { QuoteRequestEmailService } from "./quote-request-email.service.js";

import { QuoteRequestEmailWorkerService } from "./quote-request-email-worker.service.js";

export function createQuoteRequestEmailWorker(
  emailProvider: EmailProvider,
): QuoteRequestEmailWorkerService {
  // Repository
  const repository = new PrismaQuoteRequestEmailOutboxRepository();

  // Email Service
  const quoteRequestEmailService = new QuoteRequestEmailService();

  // Attachment Storage
  const quoteAttachmentStorage = new LocalQuoteAttachmentStorage();

  // Email Worker
  return new QuoteRequestEmailWorkerService(
    repository,
    emailProvider,
    quoteRequestEmailService,
    quoteAttachmentStorage,
  );
}
