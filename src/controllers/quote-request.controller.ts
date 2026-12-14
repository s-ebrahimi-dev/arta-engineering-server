import type { Request, Response, NextFunction } from "express";

import type { QuoteRequestService } from "../services/quote-request.service.js";

export class QuoteRequestController {
  constructor(private readonly quoteRequestService: QuoteRequestService) {}

  // POST /api/quote-requests
  create = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      // Implementation will be added next.
    } catch (error) {
      next(error);
    }
  };
}
