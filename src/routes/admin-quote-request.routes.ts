import { Router } from "express";

import { QuoteRequestAdminController } from "../controllers/quote-request-admin.controller.js";

import { PrismaQuoteRequestRepository } from "../repositories/prisma-quote-request.repository.js";

import { QuoteRequestAdminService } from "../services/quote-request-admin.service.js";

import { PrismaAdminAuthRepository } from "../features/admin-auth/prisma-admin-auth.repository.js";

import { AdminAuthService } from "../features/admin-auth/admin-auth.service.js";

import { requireAdminAuth } from "../features/admin-auth/admin-auth.middleware.js";
import { updateQuoteRequestStatusSchema } from "../validators/quote-request-admin.validator.js";

import { validateBody } from "../middlewares/validate.middleware.js";

import { requireTrustedAdminOrigin } from "../middlewares/admin-auth-origin.middleware.js";
import { LocalQuoteAttachmentStorage } from "../features/quote-attachments/local-quote-attachment.storage.js";
// Quote Request Dependencies
const quoteRequestRepository = new PrismaQuoteRequestRepository();

const quoteAttachmentStorage = new LocalQuoteAttachmentStorage();
const quoteRequestAdminService = new QuoteRequestAdminService(
  quoteRequestRepository,
  quoteAttachmentStorage,
);

const quoteRequestAdminController = new QuoteRequestAdminController(
  quoteRequestAdminService,
);

// Admin Authentication
const adminAuthRepository = new PrismaAdminAuthRepository();

const adminAuthService = new AdminAuthService(adminAuthRepository);

const adminAuthMiddleware = requireAdminAuth(adminAuthService);

const router = Router();

// GET /api/admin/quote-requests
router.get("/", adminAuthMiddleware, quoteRequestAdminController.getAll);

// GET /api/admin/quote-requests/stats
router.get("/stats", adminAuthMiddleware, quoteRequestAdminController.getStats);
// GET /api/admin/quote-requests/:id/attachments/:attachmentId/download
router.get(
  "/:id/attachments/:attachmentId/download",
  adminAuthMiddleware,
  quoteRequestAdminController.downloadAttachment,
);
// GET /api/admin/quote-requests/:id
router.get("/:id", adminAuthMiddleware, quoteRequestAdminController.getById);
// PATCH /api/admin/quote-requests/:id/status
router.patch(
  "/:id/status",
  requireTrustedAdminOrigin,
  adminAuthMiddleware,
  validateBody(updateQuoteRequestStatusSchema),
  quoteRequestAdminController.updateStatus,
);
export default router;
