export type QuoteRequestStatus = "NEW" | "UNDER_REVIEW" | "QUOTED" | "CLOSED";

export type QuoteRequestType =
  | "QUOTATION"
  | "TECHNICAL_CONSULTATION"
  | "PRODUCT_AVAILABILITY"
  | "OTHER";

export type QuoteRequestLocale = "FA" | "EN";

export type QuoteRequestProductCategory =
  | "PUMPS"
  | "VALVES"
  | "INSTRUMENTATION"
  | "ELECTRICAL_EQUIPMENT";

export interface CreateQuoteRequestAttachmentRecord {
  originalFilename: string;
  storedFilename: string;
  storageKey: string;
  mimeType: string;
  fileSize: bigint;
}

export interface CreateQuoteRequestEmailRecord {
  type: "ADMIN_NOTIFICATION" | "CUSTOMER_CONFIRMATION";
  recipientEmail: string;
  replyToEmail: string | null;
  subject: string;
}

export interface CreateQuoteRequestRecord {
  referenceCode: string;

  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  companyName: string | null;
  country: string | null;
  jobTitle: string | null;

  productId: string;
  quantity: number | null;

  requestType: QuoteRequestType;

  technicalRequirements: string | null;

  locale: QuoteRequestLocale;

  attachments: CreateQuoteRequestAttachmentRecord[];

  emails: CreateQuoteRequestEmailRecord[];
}

export interface QuoteRequestRecord {
  id: string;
  referenceCode: string;
  status: QuoteRequestStatus;
  createdAt: Date;
}

// Admin List Query
export interface QuoteRequestAdminListInput {
  status?: QuoteRequestStatus;
  search?: string;
  skip: number;
  take: number;
}

// Admin List Item
export interface QuoteRequestAdminListItem {
  id: string;
  referenceCode: string;
  status: QuoteRequestStatus;

  firstName: string;
  lastName: string;
  email: string;
  companyName: string | null;

  productSlug: string;
  productCategory: QuoteRequestProductCategory;

  quantity: number | null;
  requestType: QuoteRequestType;
  locale: QuoteRequestLocale;

  createdAt: Date;
  updatedAt: Date;
}

// Admin Detail
export interface QuoteRequestAdminDetail extends QuoteRequestAdminListItem {
  phone: string | null;
  country: string | null;
  jobTitle: string | null;

  technicalRequirements: string | null;

  attachments: Array<{
    id: string;
    originalFilename: string;
    storageKey: string;
    mimeType: string;
    fileSize: bigint;
    createdAt: Date;
  }>;

  statusHistory: Array<{
    id: string;
    fromStatus: QuoteRequestStatus | null;
    toStatus: QuoteRequestStatus;
    source: "SYSTEM" | "ADMIN_DASHBOARD";
    createdAt: Date;
    adminEmail: string | null;
  }>;
}

export interface QuoteRequestAdminListResult {
  items: QuoteRequestAdminListItem[];
  total: number;
}
export interface QuoteRequestAdminStats {
  total: number;
  new: number;
  underReview: number;
  quoted: number;
  closed: number;
}
export interface UpdateQuoteRequestStatusInput {
  id: string;
  expectedStatus: QuoteRequestStatus;
  toStatus: QuoteRequestStatus;
  adminUserId: string;
}
export interface QuoteRequestRepository {
  create(input: CreateQuoteRequestRecord): Promise<QuoteRequestRecord>;

  findManyForAdmin(
    input: QuoteRequestAdminListInput,
  ): Promise<QuoteRequestAdminListResult>;

  findByIdForAdmin(id: string): Promise<QuoteRequestAdminDetail | null>;
  updateStatusForAdmin(
    input: UpdateQuoteRequestStatusInput,
  ): Promise<QuoteRequestRecord | null>;

  findAttachmentForAdmin(
    quoteRequestId: string,
    attachmentId: string,
  ): Promise<QuoteRequestAdminAttachment | null>;

  getAdminStats(): Promise<QuoteRequestAdminStats>;
}
export interface QuoteRequestAdminAttachment {
  id: string;
  originalFilename: string;
  storageKey: string;
  mimeType: string;
  fileSize: bigint;
}
