import { rateLimit } from "express-rate-limit";

// Shared rate limit response
const rateLimitMessage = {
  error: {
    code: "RATE_LIMIT_EXCEEDED",
    message: "Too many requests. Please try again later.",
  },
};

// Contact Inquiry Creation Limiter
export const contactInquiryCreateRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 5,

  standardHeaders: "draft-8",

  legacyHeaders: false,

  message: rateLimitMessage,
});

// Contact Inquiry Tracking Limiter
export const contactInquiryTrackRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 10,

  standardHeaders: "draft-8",

  legacyHeaders: false,

  message: rateLimitMessage,
});

// Admin Action Preview: 20 requests per 15 minutes
export const contactInquiryAdminPreviewRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: rateLimitMessage,
});

// Admin Action Update: 5 requests per 15 minutes
export const contactInquiryAdminUpdateRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: rateLimitMessage,
});
