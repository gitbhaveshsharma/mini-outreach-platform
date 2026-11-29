import { z } from "zod";
const stepSchema = z
  .object({
    order: z.number().int().positive().optional(),
    stepNumber: z.number().int().positive().optional(),
    subject: z.string().min(1),
    body: z.string().min(1),
    delayMinutes: z.number().int().min(0),
  })
  .refine(
    (step) => step.order !== undefined || step.stepNumber !== undefined,
    "Step order is required",
  )
  .transform(({ order, stepNumber, ...step }) => ({
    ...step,
    order: order ?? stepNumber ?? 0,
  }));
export const createCampaignSchema = z.object({
  name: z.string().min(1).max(120),
  mailboxId: z.string().regex(/^[a-f\d]{24}$/i),
  steps: z
    .array(stepSchema)
    .min(1)
    .max(10)
    .refine(
      (steps) => new Set(steps.map((step) => step.order)).size === steps.length,
      "Step orders must be unique",
    )
    .refine(
      (steps) => steps.every((step, index) => step.order === index + 1),
      "Step orders must start at one and be contiguous",
    ),
});
export const updateCampaignSchema = createCampaignSchema
  .partial()
  .omit({ mailboxId: true })
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field is required",
  );
export const campaignIdSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i),
});
