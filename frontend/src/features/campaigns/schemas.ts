import { z } from 'zod';
import { UI } from '@/config/constants';
export const stepSchema = z.object({
  order: z.number().int().positive(),
  subject: z.string().min(1, 'Subject is required.'),
  body: z.string().min(1, 'Body is required.'),
  delayMinutes: z.coerce.number().int().min(0, 'Delay cannot be negative.'),
});
export const campaignSchema = z.object({
  name: z.string().min(1, 'Campaign name is required.'),
  mailboxId: z.string().min(1, 'Choose a mailbox.'),
  steps: z
    .array(stepSchema)
    .min(UI.minimumCampaignSteps, 'At least two steps are required.')
    .refine(
      (steps) => new Set(steps.map((step) => step.order)).size === steps.length,
      'Step order must be unique.',
    ),
});
export type CampaignInput = z.infer<typeof campaignSchema>;
