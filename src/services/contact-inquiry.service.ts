import type {
  ContactInquiryAdminActionRecord,
  ContactInquiryRecord,
  ContactInquiryStatus,
  ContactInquiryTrackingRecord,
  CreateContactInquiryEmailRecord,
  CreateContactInquiryInput,
  CreateContactInquiryRepositoryResult,
  UpdateContactInquiryStatusFromAdminActionResult,
} from "../features/contact-inquiries/types.js";

import type { ContactInquiryRepository } from "../repositories/contact-inquiry.repository.js";
import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { AppError } from "../utils/app-error.js";
interface ContactInquiryServiceConfig {
  adminEmail: string;
  adminActionSecret: string;
}

type AdminActionTargetStatus = Exclude<ContactInquiryStatus, "RECEIVED">;

const allowedAdminStatusTransitions: Record<
  ContactInquiryStatus,
  readonly AdminActionTargetStatus[]
> = {
  RECEIVED: ["UNDER_REVIEW", "CLOSED"],

  UNDER_REVIEW: ["REPLIED", "CLOSED"],

  REPLIED: ["CLOSED"],

  CLOSED: [],
};
export class ContactInquiryService {
  constructor(
    private readonly contactInquiryRepository: ContactInquiryRepository,
    private readonly config: ContactInquiryServiceConfig,
  ) {
    if (!config.adminEmail.trim()) {
      throw new Error("CONTACT_INQUIRY_ADMIN_EMAIL is not configured.");
    }
    if (!/^[a-f0-9]{64}$/i.test(config.adminActionSecret)) {
      throw new Error(
        "ADMIN_ACTION_SECRET must be a valid 64-character hexadecimal string.",
      );
    }
  }
  // Verify Admin Action Token
  private verifyAdminActionToken(
    inquiry: ContactInquiryAdminActionRecord,
    token: string,
    now: Date,
  ): boolean {
    // Check token format.
    if (!/^[a-f0-9]{64}$/i.test(token)) {
      return false;
    }

    // Check token expiration.
    if (inquiry.adminActionExpiresAt.getTime() <= now.getTime()) {
      return false;
    }

    // Recreate the original HMAC payload.
    const payload = [
      inquiry.id,
      inquiry.adminActionNonce,
      inquiry.adminActionExpiresAt.toISOString(),
    ].join(".");

    // Generate the expected token.
    const expectedToken = createHmac("sha256", this.config.adminActionSecret)
      .update(payload)
      .digest();

    // Convert the received hexadecimal token to a Buffer.
    const receivedToken = Buffer.from(token, "hex");

    // Constant-time comparison.
    return (
      expectedToken.length === receivedToken.length &&
      timingSafeEqual(expectedToken, receivedToken)
    );
  }
  // Preview Contact Inquiry Admin Action
  async previewAdminAction(input: { trackingCode: string; token: string }) {
    const now = new Date();

    const inquiry = await this.contactInquiryRepository.findForAdminAction(
      input.trackingCode.trim().toUpperCase(),
    );

    if (!inquiry || !this.verifyAdminActionToken(inquiry, input.token, now)) {
      throw new AppError(
        404,
        "ADMIN_ACTION_INVALID",
        "This admin action link is invalid or has expired.",
      );
    }

    return {
      trackingCode: inquiry.trackingCode,
      customerName: inquiry.fullName,
      subject: inquiry.subject,
      currentStatus: inquiry.status,
      allowedStatuses: allowedAdminStatusTransitions[inquiry.status],
    };
  }

  // Update Contact Inquiry Status from Admin Action
  async updateStatusFromAdminAction(input: {
    trackingCode: string;
    token: string;
    status: AdminActionTargetStatus;
  }): Promise<{
    trackingCode: string;
    status: AdminActionTargetStatus;
  }> {
    const now = new Date();

    // Find the inquiry.
    const inquiry = await this.contactInquiryRepository.findForAdminAction(
      input.trackingCode.trim().toUpperCase(),
    );

    // Verify token.
    if (!inquiry || !this.verifyAdminActionToken(inquiry, input.token, now)) {
      throw new AppError(
        404,
        "ADMIN_ACTION_INVALID",
        "This admin action link is invalid or has expired.",
      );
    }

    // Validate status transition.
    const allowedStatuses = allowedAdminStatusTransitions[inquiry.status];

    if (!allowedStatuses.includes(input.status)) {
      throw new AppError(
        409,
        "INVALID_STATUS_TRANSITION",
        "The requested status transition is not allowed.",
      );
    }

    // Generate a new one-time token nonce.
    const newAdminActionNonce = randomBytes(32).toString("hex");

    // Generate a new expiration date for the next action.
    const newAdminActionExpiresAt =
      input.status === "CLOSED"
        ? now
        : new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    // Prepare the next admin notification.
    const nextAdminEmail: CreateContactInquiryEmailRecord | null =
      input.status === "CLOSED"
        ? null
        : {
            type: "ADMIN_NOTIFICATION",
            recipientEmail: this.config.adminEmail.trim(),
            replyToEmail: inquiry.email,
            subject: `[${inquiry.trackingCode}] Action Required - ${input.status}`,
          };

    // Update status and consume the current token atomically.
    const result: UpdateContactInquiryStatusFromAdminActionResult =
      await this.contactInquiryRepository.updateStatusFromAdminAction({
        id: inquiry.id,

        expectedStatus: inquiry.status,
        expectedAdminActionNonce: inquiry.adminActionNonce,
        expectedAdminActionExpiresAt: inquiry.adminActionExpiresAt,

        now,

        newStatus: input.status,
        newAdminActionNonce,
        newAdminActionExpiresAt,

        nextAdminEmail,
      });

    // Handle an already consumed or expired token.
    if (result === "stale") {
      throw new AppError(
        409,
        "ADMIN_ACTION_ALREADY_USED",
        "This admin action link has already been used or is no longer valid.",
      );
    }

    return {
      trackingCode: inquiry.trackingCode,
      status: input.status,
    };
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
