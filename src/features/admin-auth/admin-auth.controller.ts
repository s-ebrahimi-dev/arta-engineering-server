import type { Request, Response, NextFunction } from "express";
import {
  ADMIN_SESSION_COOKIE_NAME,
  ADMIN_SESSION_COOKIE_OPTIONS,
  getAdminSessionToken,
} from "./admin-auth.cookie.js";
import type { AdminAuthService } from "./admin-auth.service.js";
import type { AdminLoginBody } from "./admin-auth.validator.js";

export class AdminAuthController {
  constructor(private readonly adminAuthService: AdminAuthService) {}

  // POST /api/admin-auth/login
  login = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const body = req.body as AdminLoginBody;

      const result = await this.adminAuthService.login(
        body.email,
        body.password,
      );

      res.cookie(ADMIN_SESSION_COOKIE_NAME, result.token, {
        ...ADMIN_SESSION_COOKIE_OPTIONS,
        maxAge: Math.max(0, result.expiresAt.getTime() - Date.now()),
      });

      res.status(200).json({
        data: {
          admin: result.admin,
          expiresAt: result.expiresAt,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  // POST /api/admin-auth/logout
  logout = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const token = getAdminSessionToken(req);

      if (token) {
        await this.adminAuthService.logout(token);
      }

      res.clearCookie(ADMIN_SESSION_COOKIE_NAME, ADMIN_SESSION_COOKIE_OPTIONS);

      res.status(200).json({
        data: {
          success: true,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  // GET /api/admin-auth/me
  me = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const token = getAdminSessionToken(req);

      const admin = await this.adminAuthService.authenticate(token ?? "");
      res.status(200).json({
        data: {
          admin,
        },
      });
    } catch (error) {
      next(error);
    }
  };
}
