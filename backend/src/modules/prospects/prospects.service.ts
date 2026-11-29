import { parse } from "csv-parse/sync";
import { Campaign, Prospect } from "../../models/index.js";
import { STATUS, HTTP, ERROR_CODE, CSV } from "../../config/constants.js";
import { AppError } from "../../utils/AppError.js";
export async function importCsv(
  userId: string,
  campaignId: string,
  file: Buffer,
) {
  const campaign = await Campaign.findOne({
    _id: campaignId,
    userId,
    status: STATUS.campaign.draft,
  });
  if (!campaign)
    throw new AppError(
      HTTP.notFound,
      ERROR_CODE.notFound,
      "Draft campaign not found",
    );
  let rows: Record<string, string>[];
  try {
    rows = parse(file, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      bom: true,
      relax_column_count: true,
    }) as Record<string, string>[];
  } catch (error) {
    throw new AppError(
      HTTP.badRequest,
      ERROR_CODE.validation,
      "CSV could not be parsed",
      String(error),
    );
  }
  const report: {
    imported: number;
    duplicates: number;
    invalidRows: { row: number; reason: string }[];
  } = { imported: 0, duplicates: 0, invalidRows: [] };
  const seen = new Set<string>();
  for (const [index, row] of rows.entries()) {
    const rowNumber = index + CSV.firstDataRow;
    const required = ["firstName", "lastName", "email", "company", "title"];
    const missing = required.filter((key) => !row[key]?.trim());
    if (missing.length) {
      report.invalidRows.push({
        row: rowNumber,
        reason: `Missing fields: ${missing.join(", ")}`,
      });
      continue;
    }
    const email = row.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      report.invalidRows.push({
        row: rowNumber,
        reason: "Invalid email address",
      });
      continue;
    }
    if (seen.has(email) || (await Prospect.exists({ campaignId, email }))) {
      report.duplicates += 1;
      continue;
    }
    seen.add(email);
    try {
      await Prospect.create({
        campaignId,
        firstName: row.firstName.trim(),
        lastName: row.lastName.trim(),
        email,
        company: row.company.trim(),
        title: row.title.trim(),
        status: STATUS.prospect.pending,
      });
      report.imported += 1;
    } catch (error) {
      if ((error as { code?: number }).code === 11000) report.duplicates += 1;
      else throw error;
    }
  }
  return report;
}
