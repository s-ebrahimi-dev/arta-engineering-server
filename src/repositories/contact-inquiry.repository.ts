import type {
  ContactInquiryRecord,
  ContactInquiryTrackingRecord,
  CreateContactInquiryRecord,
} from "../features/contact-inquiries/types.js";

export interface ContactInquiryRepository {
  create(
    input: CreateContactInquiryRecord,
  ): Promise<ContactInquiryRecord>;

  findForTracking(input: {
    trackingCode: string;
    email: string;
  }): Promise<ContactInquiryTrackingRecord | null>;
}