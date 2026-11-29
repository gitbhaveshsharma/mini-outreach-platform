import type { RequestHandler } from "express";
import type { ZodType } from "zod";
import { AppError } from "../utils/AppError.js";
import { ERROR_CODE, HTTP } from "../config/constants.js";
export const validate =
  (target: "body" | "query" | "params", schema: ZodType): RequestHandler =>
  (req, _res, next) => {
    const result = schema.safeParse(req[target]);
    if (!result.success)
      return next(
        new AppError(
          HTTP.badRequest,
          ERROR_CODE.validation,
          "Request validation failed",
          result.error.flatten(),
        ),
      );
    Object.assign(req, { [target]: result.data });
    next();
  };
