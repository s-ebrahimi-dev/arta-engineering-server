import type {
  ContactInquiryRecord,
  ContactInquiryTrackingRecord,
  CreateContactInquiryEmailRecord,
  CreateContactInquiryInput,
  CreateContactInquiryRepositoryResult,
} from "../features/contact-inquiries/types.js";

import type { ContactInquiryRepository } from "../repositories/contact-inquiry.repository.js";
import { createHash, randomBytes } from "node:crypto";

interface ContactInquiryServiceConfig {
  adminEmail: string;
}

export class ContactInquiryService {
  constructor(
    private readonly contactInquiryRepository: ContactInquiryRepository,
    private readonly config: ContactInquiryServiceConfig,
  ) {
    if (!config.adminEmail.trim()) {
      throw new Error("CONTACT_INQUIRY_ADMIN_EMAIL is not configured.");
    }
  }

  // Create Contact Inquiry
  async createInquiry(
    input: CreateContactInquiryInput,
  ): Promise<CreateContactInquiryRepositoryResult> {
    const normalizedInput: CreateContactInquiryInput = {
      idempotencyKey: input.idempotencyKey,
      fullName: input.fullName.trim(),
      email: input.email.trim().toLowerCase(),
      companyName: input.companyName?.trim() || null,
      subject: input.subject.trim(),
      message: input.message.trim(),
      locale: input.locale,
    };
    const requestHash = createHash("sha256")
      .update(
        JSON.stringify({
          fullName: normalizedInput.fullName,
          email: normalizedInput.email,
          companyName: normalizedInput.companyName,
          subject: normalizedInput.subject,
          message: normalizedInput.message,
          locale: normalizedInput.locale,
        }),
      )
      .digest("hex");
    const trackingCode = this.generateTrackingCode();

    const adminActionNonce = randomBytes(32).toString("hex");

    const adminActionExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const emails: CreateContactInquiryEmailRecord[] = [
      {
        type: "ADMIN_NOTIFICATION",
        recipientEmail: this.config.adminEmail.trim(),
        replyToEmail: normalizedInput.email,
        subject: `[${trackingCode}] New Contact Inquiry`,
      },
      {
        type: "CUSTOMER_CONFIRMATION",
        recipientEmail: normalizedInput.email,
        replyToEmail: null,
        subject:
          normalizedInput.locale === "FA"
            ? `تأیید دریافت پیام شما - ${trackingCode}`
            : `Inquiry Received - ${trackingCode}`,
      },
    ];

    return this.contactInquiryRepository.create({
      ...normalizedInput,
      trackingCode,
      requestHash,
      adminActionNonce,
      adminActionExpiresAt,
      emails,
    });
  }

  // Track Contact Inquiry
  async trackInquiry(input: {
    trackingCode: string;
    email: string;
  }): Promise<ContactInquiryTrackingRecord | null> {
    return this.contactInquiryRepository.findForTracking({
      trackingCode: input.trackingCode.trim().toUpperCase(),
      email: input.email.trim().toLowerCase(),
    });
  }

  // Generate Unique Tracking Code
  private generateTrackingCode(): string {
    const year = new Date().getUTCFullYear();

    const randomCode = randomBytes(10).toString("hex").toUpperCase();

    return `ART-CI-${year}-${randomCode}`;
  }
}
