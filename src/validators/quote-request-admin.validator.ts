import Joi from "joi";

import { AppError } from "../utils/app-error.js";

import type { QuoteRequestAdminListQuery } from "../services/quote-request-admin.service.js";

const quoteRequestAdminListQuerySchema = Joi.object({
  status: Joi.string()
    .valid("NEW", "UNDER_REVIEW", "QUOTED", "CLOSED")
    .optional(),

  search: Joi.string().trim().max(100).optional(),

  page: Joi.number().integer().min(1).optional(),

  pageSize: Joi.number().integer().min(1).max(100).optional(),
}).unknown(false);

// Validate Admin List Query
export function validateQuoteRequestAdminListQuery(
  query: unknown,
): QuoteRequestAdminListQuery {
  const { error, value } = quoteRequestAdminListQuerySchema.validate(query, {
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

  return value as QuoteRequestAdminListQuery;
}
export const updateQuoteRequestStatusSchema = Joi.object({
  toStatus: Joi.string()
    .valid("NEW", "UNDER_REVIEW", "QUOTED", "CLOSED")
    .required(),
}).required();

export interface UpdateQuoteRequestStatusBody {
  toStatus: "NEW" | "UNDER_REVIEW" | "QUOTED" | "CLOSED";
}
