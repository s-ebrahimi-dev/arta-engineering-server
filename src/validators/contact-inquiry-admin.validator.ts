import Joi from "joi";

import { AppError } from "../utils/app-error.js";

import type { ContactInquiryAdminTargetStatus } from "../features/contact-inquiries/types.js";

import type { ContactInquiryAdminListQuery } from "../services/contact-inquiry-admin.service.js";

const contactInquiryAdminListQuerySchema = Joi.object({
  status: Joi.string()
    .valid("RECEIVED", "UNDER_REVIEW", "REPLIED", "CLOSED")
    .optional(),

  search: Joi.string().trim().max(100).optional(),

  page: Joi.number().integer().min(1).optional(),

  pageSize: Joi.number().integer().min(1).max(100).optional(),
}).unknown(false);

// Validate Admin List Query
export function validateContactInquiryAdminListQuery(
  query: unknown,
): ContactInquiryAdminListQuery {
  const { error, value } = contactInquiryAdminListQuerySchema.validate(query, {
    abortEarly: false,
    convert: true,
  });

  if (error) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      "The submitted query parameters are invalid.",
    );
  }

  return value as ContactInquiryAdminListQuery;
}

// Update Contact Inquiry Status Schema
export const updateContactInquiryStatusSchema = Joi.object({
  toStatus: Joi.string().valid("UNDER_REVIEW", "REPLIED", "CLOSED").required(),
})
  .required()
  .unknown(false);

export interface UpdateContactInquiryStatusBody {
  toStatus: ContactInquiryAdminTargetStatus;
}
