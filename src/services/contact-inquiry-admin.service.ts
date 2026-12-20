import { randomBytes } from "node:crypto";

import { AppError } from "../utils/app-error.js";

import type {
  ContactInquiryAdminDetail,
  ContactInquiryAdminStats,
  ContactInquiryAdminTargetStatus,
  ContactInquiryStatus,
} from "../features/contact-inquiries/types.js";

import type {
  ContactInquiryRepository,
} from "../repositories/contact-inquiry.repository.js";

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;
const MAX_SEARCH_LENGTH = 100;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ALLOWED_STATUS_TRANSITIONS: Record<
  ContactInquiryStatus,
  readonly ContactInquiryAdminTargetStatus[]
> = {
  RECEIVED: ["UNDER_REVIEW", "CLOSED"],

  UNDER_REVIEW: ["REPLIED", "CLOSED"],

  REPLIED: ["CLOSED"],

  CLOSED: [],
};

export interface ContactInquiryAdminListQuery {
  status?: ContactInquiryStatus;
  search?: string;
  page?: number;
  pageSize?: number;
}

export class ContactInquiryAdminService {
  constructor(
    private readonly contactInquiryRepository: ContactInquiryRepository,
  ) {}

  // Get Contact Inquiry Statistics for Admin Dashboard
  async getStats(): Promise<ContactInquiryAdminStats> {
    return this.contactInquiryRepository.getAdminStats();
  }

  // Get Contact Inquiry List
  async findMany(query: ContactInquiryAdminListQuery) {
    const page = query.page ?? DEFAULT_PAGE;
    const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;

    if (!Number.isSafeInteger(page) || page < 1) {
      throw new AppError(
        400,
        "INVALID_PAGE",
        "Page must be a positive integer.",
      );
    }

    if (
      !Number.isSafeInteger(pageSize) ||
      pageSize < 1 ||
      pageSize > MAX_PAGE_SIZE
    ) {
      throw new AppError(
        400,
        "INVALID_PAGE_SIZE",
        `Page size must be between 1 and ${MAX_PAGE_SIZE}.`,
      );
    }

    const search = query.search?.trim();

    if (search && search.length > MAX_SEARCH_LENGTH) {
      throw new AppError(
        400,
        "SEARCH_TOO_LONG",
        `Search must not exceed ${MAX_SEARCH_LENGTH} characters.`,
      );
    }

    const skip = (page - 1) * pageSize;

    if (!Number.isSafeInteger(skip)) {
      throw new AppError(
        400,
        "INVALID_PAGINATION",
        "The requested pagination values are too large.",
      );
    }

    const result = await this.contactInquiryRepository.findManyForAdmin({
      ...(query.status ? { status: query.status } : {}),
      ...(search ? { search } : {}),
      skip,
      take: pageSize,
    });

    return {
      items: result.items,

      pagination: {
        page,
        pageSize,
        total: result.total,
        totalPages: Math.ceil(result.total / pageSize),
      },
    };
  }

  // Get Contact Inquiry Details
  async findById(id: string): Promise<ContactInquiryAdminDetail> {
    if (!UUID_PATTERN.test(id)) {
      throw new AppError(
        400,
        "INVALID_CONTACT_INQUIRY_ID",
        "The contact inquiry ID is invalid.",
      );
    }

    const inquiry = await this.contactInquiryRepository.findByIdForAdmin(id);

    if (!inquiry) {
      throw new AppError(
        404,
        "CONTACT_INQUIRY_NOT_FOUND",
        "The requested contact inquiry was not found.",
      );
    }

    return inquiry;
  }

  // Update Contact Inquiry Status from Admin Dashboard
  async updateStatus(
    id: string,
    toStatus: ContactInquiryAdminTargetStatus,
    adminUserId: string,
  ) {
    // Validate inquiry ID.
    if (!UUID_PATTERN.test(id)) {
      throw new AppError(
        400,
        "INVALID_CONTACT_INQUIRY_ID",
        "The contact inquiry ID is invalid.",
      );
    }

    // Find current inquiry.
    const currentInquiry =
      await this.contactInquiryRepository.findByIdForAdmin(id);

    if (!currentInquiry) {
      throw new AppError(
        404,
        "CONTACT_INQUIRY_NOT_FOUND",
        "The requested contact inquiry was not found.",
      );
    }

    // Validate status transition.
    const allowedStatuses = ALLOWED_STATUS_TRANSITIONS[currentInquiry.status];

    if (!allowedStatuses.includes(toStatus)) {
      throw new AppError(
        409,
        "INVALID_STATUS_TRANSITION",
        `Cannot change status from ${currentInquiry.status} to ${toStatus}.`,
      );
    }

    // Generate a new nonce to invalidate existing email action links.
    const newAdminActionNonce = randomBytes(32).toString("hex");

    // Expire the existing email action link immediately.
    const now = new Date();

    const updatedInquiry =
      await this.contactInquiryRepository.updateStatusForAdmin({
        id,
        expectedStatus: currentInquiry.status,
        toStatus,
        adminUserId,
        newAdminActionNonce,
        newAdminActionExpiresAt: now,
      });

    // Handle concurrent status updates.
    if (!updatedInquiry) {
      throw new AppError(
        409,
        "CONTACT_INQUIRY_STATUS_CONFLICT",
        "The inquiry status was changed by another operation. Refresh and try again.",
      );
    }

    return updatedInquiry;
  }
}
