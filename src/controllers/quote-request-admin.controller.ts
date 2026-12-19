import type { Request, Response, NextFunction } from "express";

import type { QuoteRequestAdminService } from "../services/quote-request-admin.service.js";
import { AppError } from "../utils/app-error.js";
import { validateQuoteRequestAdminListQuery } from "../validators/quote-request-admin.validator.js";

export class QuoteRequestAdminController {
  constructor(
    private readonly quoteRequestAdminService: QuoteRequestAdminService,
  ) {}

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
}
