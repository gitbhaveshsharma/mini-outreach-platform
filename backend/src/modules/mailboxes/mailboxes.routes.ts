import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { validate } from "../../middleware/validate.js";
import { mailboxIdSchema } from "./mailboxes.schema.js";
import {
  listMailboxes,
  connectUrl,
  disconnectMailbox,
} from "./mailboxes.controller.js";
export const mailboxesRoutes = Router();
mailboxesRoutes.get("/", asyncHandler(listMailboxes));
mailboxesRoutes.get("/connect", connectUrl);
mailboxesRoutes.delete(
  "/:id",
  validate("params", mailboxIdSchema),
  asyncHandler(disconnectMailbox),
);
