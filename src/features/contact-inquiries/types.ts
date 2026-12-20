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
  idempotencyKey: string;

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
export interface CreateContactInquiryRecord extends CreateContactInquiryInput {
  trackingCode: string;

  requestHash: string;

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

export type CreateContactInquiryRepositoryResult =
  | {
      outcome: "created";
      record: ContactInquiryRecord;
    }
  | {
      outcome: "replayed";
      record: ContactInquiryRecord;
    }
  | {
      outcome: "conflict";
    };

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
// Contact Inquiry Admin Action Record
export interface ContactInquiryAdminActionRecord {
  id: string;
  trackingCode: string;
  status: ContactInquiryStatus;

  adminActionNonce: string;
  adminActionExpiresAt: Date;

  fullName: string;
  email: string;
  companyName: string | null;
  subject: string;
  locale: ContactInquiryLocale;
}

// Update Contact Inquiry Status Input
export interface UpdateContactInquiryStatusFromAdminActionInput {
  id: string;

  expectedStatus: ContactInquiryStatus;
  expectedAdminActionNonce: string;
  expectedAdminActionExpiresAt: Date;

  now: Date;

  newStatus: ContactInquiryStatus;
  newAdminActionNonce: string;
  newAdminActionExpiresAt: Date;

  nextAdminEmail: CreateContactInquiryEmailRecord | null;
}

// Update Contact Inquiry Status Result
export type UpdateContactInquiryStatusFromAdminActionResult =
  | "updated"
  | "stale";

// Contact Inquiry Status Change Source
export type ContactInquiryStatusChangeSource =
  | "SYSTEM"
  | "ADMIN_EMAIL_LINK"
  | "ADMIN_DASHBOARD";

// Admin Status Transition Target
export type ContactInquiryAdminTargetStatus = Exclude<
  ContactInquiryStatus,
  "RECEIVED"
>;

// Admin List Query Input
export interface ContactInquiryAdminListInput {
  status?: ContactInquiryStatus;
  search?: string;
  skip: number;
  take: number;
}

// Admin List Item
export interface ContactInquiryAdminListItem {
  id: string;
  trackingCode: string;
  status: ContactInquiryStatus;

  fullName: string;
  email: string;
  companyName: string | null;

  subject: string;
  locale: ContactInquiryLocale;

  createdAt: Date;
  updatedAt: Date;
}

// Admin Detail
export interface ContactInquiryAdminDetail extends ContactInquiryAdminListItem {
  message: string;

  statusHistory: Array<{
    id: string;
    fromStatus: ContactInquiryStatus | null;
    toStatus: ContactInquiryStatus;
    source: ContactInquiryStatusChangeSource;
    createdAt: Date;
    adminEmail: string | null;
  }>;
}

// Admin List Result
export interface ContactInquiryAdminListResult {
  items: ContactInquiryAdminListItem[];
  total: number;
}

// Admin Statistics
export interface ContactInquiryAdminStats {
  total: number;
  received: number;
  underReview: number;
  replied: number;
  closed: number;
}

// Update Contact Inquiry Status from Admin Dashboard
export interface UpdateContactInquiryStatusForAdminInput {
  id: string;
  expectedStatus: ContactInquiryStatus;
  toStatus: ContactInquiryAdminTargetStatus;

  adminUserId: string;

  newAdminActionNonce: string;
  newAdminActionExpiresAt: Date;
}

// Admin Status Update Result
export interface ContactInquiryAdminStatusUpdateRecord {
  id: string;
  trackingCode: string;
  status: ContactInquiryStatus;
  updatedAt: Date;
}
