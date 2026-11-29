import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyWebhookSignature } from "../../src/integrations/nylas/webhookSignature.js";
describe("verifyWebhookSignature", () => {
  it("checks raw request bytes and rejects changed content", () => {
    const body = Buffer.from('{"id":"event"}');
    const signature = createHmac("sha256", "test-secret")
      .update(body)
      .digest("hex");
    expect(verifyWebhookSignature(body, signature, "test-secret")).toBe(true);
    expect(
      verifyWebhookSignature(
        Buffer.from('{ "id":"event"}'),
        signature,
        "test-secret",
      ),
    ).toBe(false);
  });
});
