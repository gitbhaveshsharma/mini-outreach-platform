import { describe, expect, it } from "vitest";
import { renderTemplate } from "../../src/services/templating/renderTemplate.js";
describe("renderTemplate", () => {
  it("replaces known variables and empties missing variables", () => {
    expect(
      renderTemplate("Hi {{firstName}} at {{company}} {{unknown}}", {
        firstName: "Aisha",
        lastName: "Khan",
        email: "a@example.com",
        company: "Northwind",
        title: "Lead",
      }),
    ).toBe("Hi Aisha at Northwind ");
  });
});
