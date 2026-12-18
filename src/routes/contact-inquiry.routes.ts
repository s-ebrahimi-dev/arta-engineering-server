import { Router } from "express";

import { ContactInquiryController } from "../controllers/contact-inquiry.controller.js";

import { PrismaContactInquiryRepository } from "../repositories/prisma-contact-inquiry.repository.js";

import { ContactInquiryService } from "../services/contact-inquiry.service.js";
import {
  contactInquiryCreateRateLimiter,
  contactInquiryTrackRateLimiter,
  contactInquiryAdminPreviewRateLimiter,
  contactInquiryAdminUpdateRateLimiter,
} from "../middlewares/contact-inquiry-rate-limit.middleware.js";
import { validateBody } from "../middlewares/validate.middleware.js";
import {
  createContactInquirySchema,
  trackContactInquirySchema,
  previewContactInquiryAdminActionSchema,
  updateContactInquiryStatusSchema,
} from "../validators/contact-inquiry.validator.js";

// Dependencies
const contactInquiryRepository = new PrismaContactInquiryRepository();

// Service
const contactInquiryService = new ContactInquiryService(
  contactInquiryRepository,
  {
    adminEmail: process.env.CONTACT_INQUIRY_ADMIN_EMAIL?.trim() ?? "",
    adminActionSecret: process.env.ADMIN_ACTION_SECRET?.trim() ?? "",
  },
);

// Controller
const contactInquiryController = new ContactInquiryController(
  contactInquiryService,
);

const router = Router();

// POST /api/contact-inquiries/track
router.post(
  "/track",
  contactInquiryTrackRateLimiter,
  validateBody(trackContactInquirySchema),
  contactInquiryController.track,
);
// POST /api/contact-inquiries/admin-action/preview
router.post(
  "/admin-action/preview",
  contactInquiryAdminPreviewRateLimiter,
  validateBody(previewContactInquiryAdminActionSchema),
  contactInquiryController.previewAdminAction,
);

// POST /api/contact-inquiries/admin-action
router.post(
  "/admin-action",
  contactInquiryAdminUpdateRateLimiter,
  validateBody(updateContactInquiryStatusSchema),
  contactInquiryController.updateStatusFromAdminAction,
);
// POST /api/contact-inquiries
router.post(
  "/",
  contactInquiryCreateRateLimiter,
  validateBody(createContactInquirySchema),
  contactInquiryController.create,
);

export default router;
