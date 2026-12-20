import type {
  ContactInquiryAdminActionRecord,
  ContactInquiryAdminDetail,
  ContactInquiryAdminListInput,
  ContactInquiryAdminListResult,
  ContactInquiryAdminStats,
  ContactInquiryAdminStatusUpdateRecord,
  ContactInquiryTrackingRecord,
  CreateContactInquiryRecord,
  CreateContactInquiryRepositoryResult,
  UpdateContactInquiryStatusForAdminInput,
  UpdateContactInquiryStatusFromAdminActionInput,
  UpdateContactInquiryStatusFromAdminActionResult,
} from "../features/contact-inquiries/types.js";

export interface ContactInquiryRepository {
  // Create Contact Inquiry
  create(
    input: CreateContactInquiryRecord,
  ): Promise<CreateContactInquiryRepositoryResult>;

  // Find Contact Inquiry for Customer Tracking
  findForTracking(input: {
    trackingCode: string;
    email: string;
  }): Promise<ContactInquiryTrackingRecord | null>;

  // Find Contact Inquiry for Admin Action
  findForAdminAction(
    trackingCode: string,
  ): Promise<ContactInquiryAdminActionRecord | null>;

  // Update Contact Inquiry Status using Admin Action Token
  updateStatusFromAdminAction(
    input: UpdateContactInquiryStatusFromAdminActionInput,
  ): Promise<UpdateContactInquiryStatusFromAdminActionResult>;

  // Find Contact Inquiries for Admin Dashboard
  findManyForAdmin(
    input: ContactInquiryAdminListInput,
  ): Promise<ContactInquiryAdminListResult>;

  // Find Contact Inquiry Details for Admin Dashboard
  findByIdForAdmin(id: string): Promise<ContactInquiryAdminDetail | null>;

  // Get Contact Inquiry Statistics for Admin Dashboard
  getAdminStats(): Promise<ContactInquiryAdminStats>;

  // Update Contact Inquiry Status from Admin Dashboard
  updateStatusForAdmin(
    input: UpdateContactInquiryStatusForAdminInput,
  ): Promise<ContactInquiryAdminStatusUpdateRecord | null>;
}
