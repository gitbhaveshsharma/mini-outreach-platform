import { describe, expect, it } from "vitest";
import { parse } from "csv-parse/sync";
describe("CSV parsing", () => {
  it("accepts the supplied required columns and normalizes email downstream", () => {
    const rows = parse(
      "firstName,lastName,email,company,title\nAisha,Khan,AI@example.com,Northwind,Lead",
      { columns: true, skip_empty_lines: true },
    ) as Record<string, string>[];
    expect(rows[0]).toEqual({
      firstName: "Aisha",
      lastName: "Khan",
      email: "AI@example.com",
      company: "Northwind",
      title: "Lead",
    });
  });
});
