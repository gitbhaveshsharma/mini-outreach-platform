import type { ErrorRequestHandler } from "express";
import { AppError } from "../utils/AppError.js";
import { ERROR_CODE, HTTP } from "../config/constants.js";
import { logger } from "../utils/logger.js";
export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _req,
  res,
  next,
) => {
  void next;
  const appError =
    error instanceof AppError
      ? error
      : new AppError(
          HTTP.internal,
          ERROR_CODE.internal,
          "An unexpected error occurred",
        );
  if (!(error instanceof AppError))
    logger.error({ error }, "Unhandled request error");
  res.status(appError.statusCode).json({
    success: false,
    error: {
      code: appError.code,
      message: appError.message,
      ...(appError.details ? { details: appError.details } : {}),
    },
  });
};
