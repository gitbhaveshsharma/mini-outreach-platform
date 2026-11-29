import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { loginSchema } from "./auth.schema.js";
import {
  loginController,
  logoutController,
  meController,
} from "./auth.controller.js";
export const authRoutes = Router();
authRoutes.post(
  "/login",
  validate("body", loginSchema),
  asyncHandler(loginController),
);
authRoutes.post("/logout", requireAuth, logoutController);
authRoutes.get("/me", requireAuth, asyncHandler(meController));
