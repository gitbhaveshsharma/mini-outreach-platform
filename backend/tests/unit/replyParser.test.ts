import { describe, expect, it } from "vitest";
import { stripQuotedText } from "../../src/services/replyParser/index.js";
import { ruleClassify } from "../../src/services/classifier/index.js";
import { CLASSIFICATION } from "../../src/config/constants.js";

describe("stripQuotedText", () => {
  it("removes Gmail quoted text, including a wrapped reply introduction", () => {
    const body = [
      "Yes, I can talk next week.",
      "",
      "On Sun, 29 Nov 2026, Mentor Acity <mentor@example.com>",
      "wrote:",
      "> Are you interested?",
    ].join("\n");
    expect(stripQuotedText(body)).toBe("Yes, I can talk next week.");
  });

  it("removes Outlook header blocks and quoted lines", () => {
    const body = [
      "No thanks.",
      "",
      "From: Mentor Acity <mentor@example.com>",
      "Sent: Sunday, November 29, 2026 3:00 PM",
      "To: Recipient <recipient@example.com>",
      "Subject: Following up",
      "Interested in a call?",
    ].join("\n");
    expect(stripQuotedText(body)).toBe("No thanks.");
  });

  it("removes Apple Mail trailers and forwarded-message content", () => {
    const body = [
      "Please send more details.",
      "",
      "Sent from my iPhone",
      "Begin forwarded message:",
      "unsubscribe from future updates",
    ].join("\n");
    expect(stripQuotedText(body)).toBe("Please send more details.");
  });

  it("converts HTML to text and removes Gmail quote containers and blockquotes", () => {
    const body =
      '<div>Yes, let\'s talk.</div><div class="gmail_quote">On Sun wrote:<blockquote>unsubscribe</blockquote></div>';
    expect(stripQuotedText(body)).toBe("Yes, let's talk.");
  });

  it("does not let quoted interest or unsubscribe text affect classification", () => {
    const stripped = stripQuotedText(
      "Thanks for the update.\n\nOn Sun, 29 Nov 2026, Mentor wrote:\nInterested? Reply unsubscribe to stop.",
    );
    expect(stripped).toBe("Thanks for the update.");
    expect(ruleClassify({ body: stripped }).classification).toBe(
      CLASSIFICATION.other,
    );
  });
});
