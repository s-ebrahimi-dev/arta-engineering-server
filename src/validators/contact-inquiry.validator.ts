import Joi from "joi";
import type { ContactInquiryStatus } from "../features/contact-inquiries/types.js";
export type CreateContactInquiryBody = {
  idempotencyKey: string;
  fullName: string;
  email: string;
  companyName?: string | null;
  subject: string;
  message: string;
  locale: "fa" | "en";
};

export const createContactInquirySchema = Joi.object({
  idempotencyKey: Joi.string()
    .pattern(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    )
    .required(),
  fullName: Joi.string().trim().min(2).max(150).required(),

  email: Joi.string().trim().lowercase().email().max(254).required(),

  companyName: Joi.string().trim().max(150).allow("", null),

  subject: Joi.string().trim().min(2).max(180).required(),

  message: Joi.string().trim().min(10).max(10000).required(),

  locale: Joi.string().valid("fa", "en").required(),
}).unknown(false);
export interface TrackContactInquiryBody {
  trackingCode: string;
  email: string;
}

export const trackContactInquirySchema = Joi.object({
  trackingCode: Joi.string()
    .trim()
    .uppercase()
    .pattern(/^ART-CI-\d{4}-[A-F0-9]{20}$/)
    .required(),

  email: Joi.string().trim().lowercase().email().max(254).required(),
}).unknown(false);

// Admin Action Preview Input
export interface PreviewContactInquiryAdminActionBody {
  trackingCode: string;
  token: string;
}

// Update Contact Inquiry Status Input
export interface UpdateContactInquiryStatusBody extends PreviewContactInquiryAdminActionBody {
  status: Exclude<ContactInquiryStatus, "RECEIVED">;
}
// POST /api/contact-inquiries/admin-action/preview
export const previewContactInquiryAdminActionSchema = Joi.object({
  trackingCode: Joi.string()
    .trim()
    .uppercase()
    .pattern(/^ART-CI-\d{4}-[A-F0-9]{20}$/)
    .required(),

  token: Joi.string()
    .pattern(/^[a-f0-9]{64}$/i)
    .required(),
}).unknown(false);
// POST /api/contact-inquiries/admin-action
export const updateContactInquiryStatusSchema = Joi.object({
  trackingCode: Joi.string()
    .trim()
    .uppercase()
    .pattern(/^ART-CI-\d{4}-[A-F0-9]{20}$/)
    .required(),

  token: Joi.string()
    .pattern(/^[a-f0-9]{64}$/i)
    .required(),

  status: Joi.string().valid("UNDER_REVIEW", "REPLIED", "CLOSED").required(),
}).unknown(false);
