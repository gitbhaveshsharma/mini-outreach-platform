import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { stats } from "./dashboard.controller.js";
export const dashboardRoutes = Router();
dashboardRoutes.get("/stats", asyncHandler(stats));
