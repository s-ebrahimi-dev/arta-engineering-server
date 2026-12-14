import Joi from "joi";

export const createQuoteRequestSchema = Joi.object({
  firstName: Joi.string().trim().min(1).max(100).required(),

  lastName: Joi.string().trim().min(1).max(100).required(),

  email: Joi.string().trim().email().max(254).required(),

  phone: Joi.string().trim().max(30).allow("", null),

  companyName: Joi.string().trim().max(150).allow("", null),

  country: Joi.string().trim().max(100).allow("", null),

  jobTitle: Joi.string().trim().max(100).allow("", null),

  productSlug: Joi.string().trim().min(1).max(160).required(),

  quantity: Joi.number()
    .integer()
    .positive()
    .allow(null)
    .empty("")
    .default(null),

  requestType: Joi.string()
    .valid("quotation", "technicalConsultation", "productAvailability", "other")
    .required(),

  technicalRequirements: Joi.string().trim().max(10000).allow("", null),

  locale: Joi.string().valid("fa", "en").required(),
}).unknown(false);

export type CreateQuoteRequestBody = {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
  companyName?: string | null;
  country?: string | null;
  jobTitle?: string | null;
  productSlug: string;
  quantity: number | null;
  requestType:
    | "quotation"
    | "technicalConsultation"
    | "productAvailability"
    | "other";
  technicalRequirements?: string | null;
  locale: "fa" | "en";
};
