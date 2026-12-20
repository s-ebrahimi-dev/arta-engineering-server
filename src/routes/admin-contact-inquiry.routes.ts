import { Router } from "express";

import { ContactInquiryAdminController } from "../controllers/contact-inquiry-admin.controller.js";

import { PrismaContactInquiryRepository } from "../repositories/prisma-contact-inquiry.repository.js";

import { ContactInquiryAdminService } from "../services/contact-inquiry-admin.service.js";

import { PrismaAdminAuthRepository } from "../features/admin-auth/prisma-admin-auth.repository.js";

import { AdminAuthService } from "../features/admin-auth/admin-auth.service.js";

import { requireAdminAuth } from "../features/admin-auth/admin-auth.middleware.js";

import { updateContactInquiryStatusSchema } from "../validators/contact-inquiry-admin.validator.js";

import { validateBody } from "../middlewares/validate.middleware.js";

import { requireTrustedAdminOrigin } from "../middlewares/admin-auth-origin.middleware.js";

// Contact Inquiry Dependencies
const contactInquiryRepository = new PrismaContactInquiryRepository();

const contactInquiryAdminService = new ContactInquiryAdminService(
  contactInquiryRepository,
);

const contactInquiryAdminController = new ContactInquiryAdminController(
  contactInquiryAdminService,
);

// Admin Authentication
const adminAuthRepository = new PrismaAdminAuthRepository();

const adminAuthService = new AdminAuthService(adminAuthRepository);

const adminAuthMiddleware = requireAdminAuth(adminAuthService);

const router = Router();

// GET /api/admin/contact-inquiries/stats
router.get(
  "/stats",
  adminAuthMiddleware,
  contactInquiryAdminController.getStats,
);

// GET /api/admin/contact-inquiries
router.get("/", adminAuthMiddleware, contactInquiryAdminController.getAll);

// GET /api/admin/contact-inquiries/:id
router.get("/:id", adminAuthMiddleware, contactInquiryAdminController.getById);

// PATCH /api/admin/contact-inquiries/:id/status
router.patch(
  "/:id/status",
  requireTrustedAdminOrigin,
  adminAuthMiddleware,
  validateBody(updateContactInquiryStatusSchema),
  contactInquiryAdminController.updateStatus,
);

export default router;
