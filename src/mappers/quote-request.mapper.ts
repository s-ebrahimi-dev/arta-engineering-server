import type { CreateQuoteRequestRecord } from "../repositories/quote-request.repository.js";

export type QuoteRequestTypeInput =
  | "quotation"
  | "technicalConsultation"
  | "productAvailability"
  | "other";

export type QuoteRequestLocaleInput = "fa" | "en";

const requestTypeMap: Record<
  QuoteRequestTypeInput,
  CreateQuoteRequestRecord["requestType"]
> = {
  quotation: "QUOTATION",
  technicalConsultation: "TECHNICAL_CONSULTATION",
  productAvailability: "PRODUCT_AVAILABILITY",
  other: "OTHER",
};

export function mapQuoteRequestType(
  requestType: QuoteRequestTypeInput,
): CreateQuoteRequestRecord["requestType"] {
  return requestTypeMap[requestType];
}

export function mapQuoteRequestLocale(
  locale: QuoteRequestLocaleInput,
): CreateQuoteRequestRecord["locale"] {
  return locale === "fa" ? "FA" : "EN";
}
