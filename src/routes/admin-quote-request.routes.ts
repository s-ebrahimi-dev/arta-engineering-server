import { Router } from "express";

import { QuoteRequestAdminController } from "../controllers/quote-request-admin.controller.js";

import { PrismaQuoteRequestRepository } from "../repositories/prisma-quote-request.repository.js";

import { QuoteRequestAdminService } from "../services/quote-request-admin.service.js";

import { PrismaAdminAuthRepository } from "../features/admin-auth/prisma-admin-auth.repository.js";

import { AdminAuthService } from "../features/admin-auth/admin-auth.service.js";

import { requireAdminAuth } from "../features/admin-auth/admin-auth.middleware.js";

// Quote Request Dependencies
const quoteRequestRepository = new PrismaQuoteRequestRepository();

const quoteRequestAdminService = new QuoteRequestAdminService(
  quoteRequestRepository,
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

// GET /api/admin/quote-requests/:id
router.get("/:id", adminAuthMiddleware, quoteRequestAdminController.getById);

export default router;
