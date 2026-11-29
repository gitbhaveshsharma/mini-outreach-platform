import { Router } from "express";
import multer from "multer";
import { env } from "../../config/env.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { validate } from "../../middleware/validate.js";
import { importQuerySchema, listQuerySchema } from "./prospects.schema.js";
import { importController, listController } from "./prospects.controller.js";
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.UPLOAD_MAX_BYTES, files: 1 },
  fileFilter: (_req, file, callback) =>
    callback(
      null,
      file.mimetype === "text/csv" || file.originalname.endsWith(".csv"),
    ),
});
export const prospectsRoutes = Router();
prospectsRoutes.post(
  "/import",
  validate("query", importQuerySchema),
  upload.single("file"),
  asyncHandler(importController),
);
prospectsRoutes.get(
  "/",
  validate("query", listQuerySchema),
  asyncHandler(listController),
);
