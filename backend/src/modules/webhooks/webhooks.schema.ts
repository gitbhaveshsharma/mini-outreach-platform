import { z } from "zod";
export const challengeQuery = z.object({ challenge: z.string().min(1) });
export const webhookBody = z
  .object({
    id: z.string(),
    type: z.string(),
    data: z
      .object({
        object: z
          .object({
            id: z.string(),
            thread_id: z.string().optional(),
            grant_id: z.string().optional(),
            subject: z.string().optional(),
            body: z.string().optional(),
            snippet: z.string().optional(),
            date: z.number().optional(),
            from: z
              .array(
                z.object({
                  email: z.string().email(),
                  name: z.string().optional(),
                }),
              )
              .optional(),
            to: z
              .array(
                z.object({
                  email: z.string().email(),
                  name: z.string().optional(),
                }),
              )
              .optional(),
            headers: z
              .array(z.object({ name: z.string(), value: z.string() }))
              .optional(),
          })
          .passthrough()
          .optional(),
      })
      .optional(),
  })
  .passthrough();
