import type { Request, Response, NextFunction } from "express";

import type { QuoteRequestAdminService } from "../services/quote-request-admin.service.js";
import { AppError } from "../utils/app-error.js";
import { validateQuoteRequestAdminListQuery } from "../validators/quote-request-admin.validator.js";
import type { AuthenticatedAdmin } from "../features/admin-auth/admin-auth.service.js";
import type { UpdateQuoteRequestStatusBody } from "../validators/quote-request-admin.validator.js";

export class QuoteRequestAdminController {
  constructor(
    private readonly quoteRequestAdminService: QuoteRequestAdminService,
  ) {}

  // GET /api/admin/quote-requests/stats
  getStats = async (
    _req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const result = await this.quoteRequestAdminService.getStats();

      res.status(200).json({
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  // GET /api/admin/quote-requests
  getAll = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const query = validateQuoteRequestAdminListQuery(req.query);

      const result = await this.quoteRequestAdminService.findMany(query);

      res.status(200).json({
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  // GET /api/admin/quote-requests/:id
  getById = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const requestId = req.params.id;

      if (typeof requestId !== "string") {
        throw new AppError(
          400,
          "INVALID_QUOTE_REQUEST_ID",
          "The quote request ID is invalid.",
        );
      }

      const result = await this.quoteRequestAdminService.findById(requestId);
      res.status(200).json({
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };
  // PATCH /api/admin/quote-requests/:id/status
  updateStatus = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const requestId = req.params.id;

      if (typeof requestId !== "string") {
        throw new AppError(
          400,
          "INVALID_QUOTE_REQUEST_ID",
          "The quote request ID is invalid.",
        );
      }

      const body = req.body as UpdateQuoteRequestStatusBody;

      const admin = res.locals.admin as AuthenticatedAdmin | undefined;

      if (!admin) {
        throw new AppError(401, "UNAUTHORIZED", "Authentication required.");
      }

      const result = await this.quoteRequestAdminService.updateStatus(
        requestId,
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
  // GET /api/admin/quote-requests/:id/attachments/:attachmentId/download
  downloadAttachment = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const requestId = req.params.id;
      const attachmentId = req.params.attachmentId;

      if (typeof requestId !== "string" || typeof attachmentId !== "string") {
        throw new AppError(
          400,
          "INVALID_ATTACHMENT_ID",
          "The attachment ID is invalid.",
        );
      }

      const file = await this.quoteRequestAdminService.downloadAttachment(
        requestId,
        attachmentId,
      );

      const fallbackFilename = file.filename.replace(
        /[^\x20-\x7E]|["\\]/g,
        "_",
      );

      const encodedFilename = encodeURIComponent(file.filename).replace(
        /[!'()*]/g,
        (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
      );

      res
        .status(200)
        .set({
          "Content-Type": file.contentType,
          "Content-Length": String(file.content.length),
          "Content-Disposition": `attachment; filename="${fallbackFilename}"; filename*=UTF-8''${encodedFilename}`,
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "private, no-store",
        })
        .send(file.content);
    } catch (error) {
      next(error);
    }
  };
}
