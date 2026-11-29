import { describe, expect, it } from "vitest";
import { createCampaignSchema } from "../../src/modules/campaigns/campaigns.schema.js";

describe("createCampaignSchema", () => {
  it("normalizes the supplied stepNumber field to order", () => {
    const campaign = createCampaignSchema.parse({
      name: "Demo",
      mailboxId: "507f1f77bcf86cd799439011",
      steps: [
        {
          stepNumber: 1,
          delayMinutes: 0,
          subject: "Hi {{firstName}}",
          body: "Hello",
        },
      ],
    });
    expect(campaign.steps[0].order).toBe(1);
  });
});
