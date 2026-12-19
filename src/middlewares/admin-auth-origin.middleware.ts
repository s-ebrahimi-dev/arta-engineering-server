import type { RequestHandler } from "express";

import { AppError } from "../utils/app-error.js";
import { isAllowedClientOrigin } from "../config/client-origin.config.js";

export const requireTrustedAdminOrigin: RequestHandler = (req, _res, next) => {
  const origin = req.get("origin");

  if (!origin || !isAllowedClientOrigin(origin)) {
    next(new AppError(403, "INVALID_ORIGIN", "Request origin is not allowed."));

    return;
  }

  next();
};
