import { loadSmtpEmailConfig } from "../../../config/email.config.js";

import type { EmailProvider } from "./email.provider.js";

import { PrismaEmailOutboxRepository } from "./prisma-email-outbox.repository.js";

import { SmtpEmailProvider } from "./smtp-email.provider.js";

import { EtherealEmailProvider } from "./ethereal-email.provider.js";

import { InquiryEmailService } from "./inquiry-email.service.js";

import { EmailWorkerService } from "./email-worker.service.js";
import { createQuoteRequestEmailWorker } from "../../quote-requests/email/quote-request-email-worker.factory.js";

import type { QuoteRequestEmailWorkerService } from "../../quote-requests/email/quote-request-email-worker.service.js";
export interface EmailWorkerRuntime {
  worker: EmailWorkerService;
  quoteRequestWorker: QuoteRequestEmailWorkerService;
  provider: EmailProvider;
}

export async function createEmailWorkerRuntime(): Promise<EmailWorkerRuntime | null> {
  const providerMode = (process.env.EMAIL_PROVIDER ?? "disabled")
    .trim()
    .toLowerCase();

  // Email Provider is disabled.
  if (providerMode === "disabled") {
    return null;
  }

  // Public Website URL
  const publicSiteUrl = process.env.PUBLIC_SITE_URL?.trim();

  if (!publicSiteUrl) {
    throw new Error(
      "PUBLIC_SITE_URL is required when Email Provider is enabled.",
    );
  }

  const parsedUrl = new URL(publicSiteUrl);

  if (!["http:", "https:"].includes(parsedUrl.protocol)) {
    throw new Error("PUBLIC_SITE_URL must use HTTP or HTTPS.");
  }
  // Admin Action Secret
  const adminActionSecret = process.env.ADMIN_ACTION_SECRET?.trim();

  if (!adminActionSecret || !/^[a-f0-9]{64}$/i.test(adminActionSecret)) {
    throw new Error(
      "ADMIN_ACTION_SECRET must be a valid 64-character hexadecimal string.",
    );
  }
  // Initialize Email Provider
  let provider: EmailProvider;

  switch (providerMode) {
    case "ethereal": {
      provider = await EtherealEmailProvider.create();

      console.log("Using Ethereal test email provider.");

      break;
    }

    case "smtp": {
      const smtpConfig = loadSmtpEmailConfig();

      if (!smtpConfig) {
        throw new Error(
          "SMTP provider selected, but SMTP configuration is missing.",
        );
      }

      provider = new SmtpEmailProvider(smtpConfig);

      console.log("Using SMTP email provider.");

      break;
    }

    default:
      throw new Error(`Unsupported EMAIL_PROVIDER: ${providerMode}`);
  }

  // Outbox Repository
  const repository = new PrismaEmailOutboxRepository();

  // Inquiry Email Service
  const inquiryEmailService = new InquiryEmailService({
    publicSiteUrl: parsedUrl.origin,
    adminActionSecret,
  });

  // Email Worker
  const worker = new EmailWorkerService(
    repository,
    provider,
    inquiryEmailService,
  );
  const quoteRequestWorker = createQuoteRequestEmailWorker(provider);
  return {
    worker,
    quoteRequestWorker,
    provider,
  };
}
