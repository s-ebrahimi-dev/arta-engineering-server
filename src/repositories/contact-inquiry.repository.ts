import type {
  ContactInquiryAdminActionRecord,
  ContactInquiryRecord,
  ContactInquiryTrackingRecord,
  CreateContactInquiryRecord,
  CreateContactInquiryRepositoryResult,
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
}
