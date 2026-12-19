import { Router } from "express";

import { AdminAuthController } from "../features/admin-auth/admin-auth.controller.js";

import { AdminAuthService } from "../features/admin-auth/admin-auth.service.js";

import { PrismaAdminAuthRepository } from "../features/admin-auth/prisma-admin-auth.repository.js";

import { adminLoginSchema } from "../features/admin-auth/admin-auth.validator.js";

import { validateBody } from "../middlewares/validate.middleware.js";

import { adminLoginRateLimiter } from "../middlewares/admin-auth-rate-limit.middleware.js";

import { requireTrustedAdminOrigin } from "../middlewares/admin-auth-origin.middleware.js";

// Repository
const adminAuthRepository = new PrismaAdminAuthRepository();

// Service
const adminAuthService = new AdminAuthService(adminAuthRepository);

// Controller
const adminAuthController = new AdminAuthController(adminAuthService);

const router = Router();

// POST /api/admin-auth/login
router.post(
  "/login",
  requireTrustedAdminOrigin,
  adminLoginRateLimiter,
  validateBody(adminLoginSchema),
  adminAuthController.login,
);

// POST /api/admin-auth/logout
router.post("/logout", requireTrustedAdminOrigin, adminAuthController.logout);

// GET /api/admin-auth/me
router.get("/me", adminAuthController.me);

export default router;
