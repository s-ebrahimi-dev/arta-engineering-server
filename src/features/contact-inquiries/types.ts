// Contact Inquiry Status
export type ContactInquiryStatus =
  | "RECEIVED"
  | "UNDER_REVIEW"
  | "REPLIED"
  | "CLOSED";

// Contact Inquiry Locale
export type ContactInquiryLocale = "FA" | "EN";

// Contact Inquiry Email Type
export type ContactInquiryEmailType =
  | "ADMIN_NOTIFICATION"
  | "CUSTOMER_CONFIRMATION";

// Contact Inquiry Form Input
export interface CreateContactInquiryInput {
  fullName: string;
  email: string;
  companyName: string | null;
  subject: string;
  message: string;
  locale: ContactInquiryLocale;
}

// Email Outbox Record Input
export interface CreateContactInquiryEmailRecord {
  type: ContactInquiryEmailType;
  recipientEmail: string;
  replyToEmail: string | null;
  subject: string;
}

// Normalized Contact Inquiry Record
export interface CreateContactInquiryRecord
  extends CreateContactInquiryInput {
  trackingCode: string;

  adminActionNonce: string;
  adminActionExpiresAt: Date;

  emails: CreateContactInquiryEmailRecord[];
}

// Contact Inquiry Creation Result
export interface ContactInquiryRecord {
  id: string;
  trackingCode: string;
  status: ContactInquiryStatus;
  createdAt: Date;
  updatedAt: Date;
}

// Public Status History Item
export interface ContactInquiryStatusHistoryItem {
  status: ContactInquiryStatus;
  createdAt: Date;
}

// Public Tracking Result
export interface ContactInquiryTrackingRecord {
  trackingCode: string;
  status: ContactInquiryStatus;
  createdAt: Date;
  updatedAt: Date;
  statusHistory: ContactInquiryStatusHistoryItem[];
}