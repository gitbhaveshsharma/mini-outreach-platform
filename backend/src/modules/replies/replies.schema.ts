import { z } from "zod";
export const replyQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(25),
  campaignId: z.string().optional(),
  classification: z
    .enum(["INTERESTED", "NOT_INTERESTED", "OOO_AUTOMATED", "OTHER"])
    .optional(),
});
