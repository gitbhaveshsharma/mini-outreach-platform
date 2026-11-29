import { describe, expect, it } from "vitest";
import { ruleClassify } from "../../src/services/classifier/ruleClassifier.js";
import fixture from "../../../task_assets/sample_classify_replies.json" with { type: "json" };

describe("rule classifier", () => {
  for (const sample of fixture.samples)
    it(`classifies ${sample.expected}`, () => {
      expect(ruleClassify({ body: sample.text }).classification).toBe(
        sample.expected,
      );
    });
});
