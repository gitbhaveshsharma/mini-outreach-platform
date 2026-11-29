import { Router } from "express";
import mongoose from "mongoose";
import { HTTP } from "../../config/constants.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

export const healthRoutes = Router();

healthRoutes.get(
  "/",
  asyncHandler(async (_req, res) => {
    const connected = mongoose.connection.readyState === 1;
    res.status(connected ? HTTP.ok : HTTP.serviceUnavailable).json({
      success: connected,
      data: { database: connected ? "connected" : "disconnected" },
    });
  }),
);
