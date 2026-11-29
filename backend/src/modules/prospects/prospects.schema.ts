import { z } from "zod";
import { STATUS } from "../../config/constants.js";
export const importQuerySchema = z.object({
  campaignId: z.string().regex(/^[a-f\d]{24}$/i),
});
export const listQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(25),
  campaignId: z.string().optional(),
  status: z
    .enum(Object.values(STATUS.prospect) as [string, ...string[]])
    .optional(),
  search: z.string().optional(),
});
