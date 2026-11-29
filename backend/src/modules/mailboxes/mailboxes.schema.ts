import { z } from "zod";
export const mailboxIdSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i),
});
export const oauthQuerySchema = z
  .object({ code: z.string().optional(), state: z.string().optional() })
  .passthrough();
