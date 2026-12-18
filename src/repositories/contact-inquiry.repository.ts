import type {
  ContactInquiryRecord,
  ContactInquiryTrackingRecord,
  CreateContactInquiryRecord,
  CreateContactInquiryRepositoryResult,
} from "../features/contact-inquiries/types.js";

export interface ContactInquiryRepository {
  create(
    input: CreateContactInquiryRecord,
  ): Promise<CreateContactInquiryRepositoryResult>;

  findForTracking(input: {
    trackingCode: string;
    email: string;
  }): Promise<ContactInquiryTrackingRecord | null>;
}
