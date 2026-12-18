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
