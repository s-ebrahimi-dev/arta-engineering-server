export interface CreateQuoteRequestEmailRecord {
  type: "ADMIN_NOTIFICATION" | "CUSTOMER_CONFIRMATION";
  recipientEmail: string;
  replyToEmail: string | null;
  subject: string;
}
export interface CreateQuoteRequestAttachmentRecord {
  originalFilename: string;
  storedFilename: string;
  storageKey: string;
  mimeType: string;
  fileSize: bigint;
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

  requestType:
    | "QUOTATION"
    | "TECHNICAL_CONSULTATION"
    | "PRODUCT_AVAILABILITY"
    | "OTHER";

  technicalRequirements: string | null;

  locale: "FA" | "EN";

  attachments: CreateQuoteRequestAttachmentRecord[];
  emails: CreateQuoteRequestEmailRecord[];
}

export interface QuoteRequestRecord {
  id: string;
  referenceCode: string;
  status: "NEW" | "UNDER_REVIEW" | "QUOTED" | "CLOSED";
  createdAt: Date;
}

export interface QuoteRequestRepository {
  create(input: CreateQuoteRequestRecord): Promise<QuoteRequestRecord>;
}
