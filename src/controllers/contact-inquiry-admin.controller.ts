import type { Request, Response, NextFunction } from "express";

import type { ContactInquiryAdminService } from "../services/contact-inquiry-admin.service.js";

import { AppError } from "../utils/app-error.js";

import {
  validateContactInquiryAdminListQuery,
  type UpdateContactInquiryStatusBody,
} from "../validators/contact-inquiry-admin.validator.js";

import type { AuthenticatedAdmin } from "../features/admin-auth/admin-auth.service.js";

export class ContactInquiryAdminController {
  constructor(
    private readonly contactInquiryAdminService: ContactInquiryAdminService,
  ) {}

  // GET /api/admin/contact-inquiries/stats
  getStats = async (
    _req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const result = await this.contactInquiryAdminService.getStats();

      res.status(200).json({
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  // GET /api/admin/contact-inquiries
  getAll = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const query = validateContactInquiryAdminListQuery(req.query);

      const result = await this.contactInquiryAdminService.findMany(query);

      res.status(200).json({
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  // GET /api/admin/contact-inquiries/:id
  getById = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const inquiryId = req.params.id;

      if (typeof inquiryId !== "string") {
        throw new AppError(
          400,
          "INVALID_CONTACT_INQUIRY_ID",
          "The contact inquiry ID is invalid.",
        );
      }

      const result = await this.contactInquiryAdminService.findById(inquiryId);

      res.status(200).json({
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  // PATCH /api/admin/contact-inquiries/:id/status
  updateStatus = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const inquiryId = req.params.id;

      if (typeof inquiryId !== "string") {
        throw new AppError(
          400,
          "INVALID_CONTACT_INQUIRY_ID",
          "The contact inquiry ID is invalid.",
        );
      }

      const body = req.body as UpdateContactInquiryStatusBody;

      const admin = res.locals.admin as AuthenticatedAdmin | undefined;

      if (!admin) {
        throw new AppError(401, "UNAUTHORIZED", "Authentication required.");
      }

      const result = await this.contactInquiryAdminService.updateStatus(
        inquiryId,
        body.toStatus,
        admin.id,
      );

      res.status(200).json({
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };
}
