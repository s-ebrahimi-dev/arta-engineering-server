import Joi from "joi";

export type CreateContactInquiryBody = {
  fullName: string;
  email: string;
  companyName?: string | null;
  subject: string;
  message: string;
  locale: "fa" | "en";
};

export const createContactInquirySchema = Joi.object({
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

  email: Joi.string()
    .trim()
    .lowercase()
    .email()
    .max(254)
    .required(),
}).unknown(false);