import { describe, expect, it } from "vitest";
import { getOAuthCallbackRedirect } from "../../src/modules/mailboxes/mailboxes.controller.js";
import { OAUTH_CALLBACK } from "../../src/config/constants.js";

describe("getOAuthCallbackRedirect", () => {
  it("builds the success redirect for the frontend mailbox page", () => {
    expect(getOAuthCallbackRedirect(OAUTH_CALLBACK.connected)).toBe(
      "http://localhost:3000/mailboxes?status=connected",
    );
  });

  it("includes a short reason code for OAuth failures", () => {
    expect(
      getOAuthCallbackRedirect(
        OAUTH_CALLBACK.error,
        OAUTH_CALLBACK.invalidState,
      ),
    ).toBe("http://localhost:3000/mailboxes?status=error&reason=invalid_state");
  });
});
