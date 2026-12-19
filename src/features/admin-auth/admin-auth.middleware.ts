import type { RequestHandler } from "express";
import { getAdminSessionToken } from "./admin-auth.cookie.js";
import { AppError } from "../../utils/app-error.js";

import type { AdminAuthService } from "./admin-auth.service.js";

const SESSION_COOKIE_NAME = "arta_admin_session";

// Require Authenticated Admin
export function requireAdminAuth(
  adminAuthService: AdminAuthService,
): RequestHandler {
  return async (req, res, next) => {
    try {
      const token = getAdminSessionToken(req);

      if (!token) {
        throw new AppError(401, "UNAUTHORIZED", "Authentication required.");
      }

      const admin = await adminAuthService.authenticate(token);

      // Make authenticated admin available to controllers.
      res.locals.admin = admin;

      next();
    } catch (error) {
      next(error);
    }
  };
}
