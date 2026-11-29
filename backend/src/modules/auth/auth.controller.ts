import type { Request, Response } from "express";
import { env } from "../../config/env.js";
import { HTTP } from "../../config/constants.js";
import { login } from "./auth.service.js";
export async function loginController(
  req: Request,
  res: Response,
): Promise<void> {
  const result = await login(
    req.body.email as string,
    req.body.password as string,
  );
  res.cookie(env.COOKIE_NAME, result.token, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    maxAge: env.COOKIE_MAX_AGE_MS,
  });
  res.status(HTTP.ok).json({ success: true, data: { user: result.user } });
}
export function logoutController(_req: Request, res: Response): void {
  res.clearCookie(env.COOKIE_NAME, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
  });
  res.json({ success: true, data: { loggedOut: true } });
}
export async function meController(req: Request, res: Response): Promise<void> {
  const { User } = await import("../../models/index.js");
  const user = await User.findById(req.userId).select("email");
  res.json({
    success: true,
    data: { user: user ? { id: String(user._id), email: user.email } : null },
  });
}
