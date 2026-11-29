import { Router } from "express";
import { validate } from "../../middleware/validate.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { replyQuerySchema } from "./replies.schema.js";
import { listReplies } from "./replies.controller.js";
export const repliesRoutes = Router();
repliesRoutes.get(
  "/",
  validate("query", replyQuerySchema),
  asyncHandler(listReplies),
);
