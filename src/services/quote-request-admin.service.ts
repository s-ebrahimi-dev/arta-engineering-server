import { AppError } from "../utils/app-error.js";

import type {
  QuoteRequestRepository,
  QuoteRequestStatus,
  QuoteRequestAdminDetail,
  QuoteRequestAdminStats,
} from "../repositories/quote-request.repository.js";
import type { QuoteAttachmentStorage } from "../features/quote-attachments/quote-attachment.storage.js";
const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;
const MAX_SEARCH_LENGTH = 100;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ALLOWED_STATUS_TRANSITIONS: Record<
  QuoteRequestStatus,
  readonly QuoteRequestStatus[]
> = {
  NEW: ["UNDER_REVIEW", "CLOSED"],

  UNDER_REVIEW: ["QUOTED", "CLOSED"],

  QUOTED: ["CLOSED"],

  CLOSED: [],
};
export interface QuoteRequestAdminListQuery {
  status?: QuoteRequestStatus;
  search?: string;
  page?: number;
  pageSize?: number;
}

type QuoteRequestAdminDetailResponse = Omit<
  QuoteRequestAdminDetail,
  "attachments"
> & {
  attachments: Array<
    Omit<QuoteRequestAdminDetail["attachments"][number], "fileSize"> & {
      fileSize: string;
    }
  >;
};

export class QuoteRequestAdminService {
  constructor(
    private readonly quoteRequestRepository: QuoteRequestRepository,
    private readonly quoteAttachmentStorage: QuoteAttachmentStorage,
  ) {}

  // Get Quote Request Statistics for Admin Dashboard
  async getStats(): Promise<QuoteRequestAdminStats> {
    return this.quoteRequestRepository.getAdminStats();
  }

  // Get Quote Request List
  async findMany(query: QuoteRequestAdminListQuery) {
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

    const result = await this.quoteRequestRepository.findManyForAdmin({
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

  // Get Quote Request Details
  async findById(id: string): Promise<QuoteRequestAdminDetailResponse> {
    if (!UUID_PATTERN.test(id)) {
      throw new AppError(
        400,
        "INVALID_QUOTE_REQUEST_ID",
        "The quote request ID is invalid.",
      );
    }

    const request = await this.quoteRequestRepository.findByIdForAdmin(id);

    if (!request) {
      throw new AppError(
        404,
        "QUOTE_REQUEST_NOT_FOUND",
        "The requested quote request was not found.",
      );
    }

    // Convert BigInt values before returning JSON-compatible data.
    return {
      ...request,

      attachments: request.attachments.map((attachment) => ({
        ...attachment,
        fileSize: attachment.fileSize.toString(),
      })),
    };
  }
  // Update Quote Request Status
  async updateStatus(
    id: string,
    toStatus: QuoteRequestStatus,
    adminUserId: string,
  ) {
    // Validate request ID.
    if (!UUID_PATTERN.test(id)) {
      throw new AppError(
        400,
        "INVALID_QUOTE_REQUEST_ID",
        "The quote request ID is invalid.",
      );
    }

    // Find current request.
    const currentRequest =
      await this.quoteRequestRepository.findByIdForAdmin(id);

    if (!currentRequest) {
      throw new AppError(
        404,
        "QUOTE_REQUEST_NOT_FOUND",
        "The requested quote request was not found.",
      );
    }

    const allowedStatuses = ALLOWED_STATUS_TRANSITIONS[currentRequest.status];

    // Validate status transition.
    if (!allowedStatuses.includes(toStatus)) {
      throw new AppError(
        409,
        "INVALID_STATUS_TRANSITION",
        `Cannot change status from ${currentRequest.status} to ${toStatus}.`,
      );
    }

    // Update status and create history event atomically.
    const updatedRequest =
      await this.quoteRequestRepository.updateStatusForAdmin({
        id,
        expectedStatus: currentRequest.status,
        toStatus,
        adminUserId,
      });

    // Handle concurrent status updates.
    if (!updatedRequest) {
      throw new AppError(
        409,
        "QUOTE_REQUEST_STATUS_CONFLICT",
        "The request status was changed by another operation. Refresh and try again.",
      );
    }

    return updatedRequest;
  }
  // Download Quote Request Attachment
  async downloadAttachment(requestId: string, attachmentId: string) {
    if (!UUID_PATTERN.test(requestId) || !UUID_PATTERN.test(attachmentId)) {
      throw new AppError(
        400,
        "INVALID_ATTACHMENT_ID",
        "The attachment ID is invalid.",
      );
    }

    const attachment = await this.quoteRequestRepository.findAttachmentForAdmin(
      requestId,
      attachmentId,
    );

    if (!attachment) {
      throw new AppError(
        404,
        "ATTACHMENT_NOT_FOUND",
        "The requested attachment was not found.",
      );
    }

    if (attachment.mimeType !== "application/pdf") {
      throw new AppError(
        500,
        "INVALID_STORED_ATTACHMENT",
        "The stored attachment is invalid.",
      );
    }

    const content = await this.quoteAttachmentStorage.read(
      attachment.storageKey,
    );

    if (
      content.length === 0 ||
      content.length > 5 * 1024 * 1024 ||
      BigInt(content.length) !== attachment.fileSize ||
      !content.subarray(0, 5).equals(Buffer.from("%PDF-"))
    ) {
      throw new AppError(
        500,
        "INVALID_STORED_ATTACHMENT",
        "The stored PDF could not be verified.",
      );
    }

    const safeFilename =
      attachment.originalFilename
        .replace(/[\\/\u0000-\u001f\u007f]/g, "_")
        .replace(/["<>]/g, "_")
        .trim() || "quote-attachment.pdf";

    return {
      filename: safeFilename.toLowerCase().endsWith(".pdf")
        ? safeFilename
        : `${safeFilename}.pdf`,
      content,
      contentType: "application/pdf" as const,
    };
  }
}
