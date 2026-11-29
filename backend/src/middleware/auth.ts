import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { ERROR_CODE, HTTP } from "../config/constants.js";
import { AppError } from "../utils/AppError.js";
/* eslint-disable @typescript-eslint/no-namespace */
declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}
export const requireAuth: RequestHandler = (req, _res, next) => {
  try {
    const token = req.cookies?.[env.COOKIE_NAME] as string | undefined;
    if (!token) throw new Error("missing");
    const payload = jwt.verify(token, env.JWT_SECRET) as jwt.JwtPayload;
    if (typeof payload.sub !== "string") throw new Error("invalid");
    req.userId = payload.sub;
    next();
  } catch {
    next(
      new AppError(
        HTTP.unauthorized,
        ERROR_CODE.unauthorized,
        "Authentication required",
      ),
    );
  }
};
