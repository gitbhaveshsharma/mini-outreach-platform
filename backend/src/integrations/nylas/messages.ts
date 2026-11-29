import { NYLAS, RECONCILIATION } from "../../config/constants.js";
import { nylasRequest } from "./client.js";
import type { NylasMessage, NylasMessageListResponse } from "./types.js";
export async function findMessageByJob(input: {
  grantId: string;
  jobId: string;
  recipient: string;
  subject: string;
  createdAt: Date;
}): Promise<NylasMessage | undefined> {
  const searchAfter = Math.floor(
    (input.createdAt.getTime() - RECONCILIATION.searchWindowMs) / 1000,
  );
  let cursor: string | undefined;
  for (let page = 0; page < RECONCILIATION.maximumPages; page += 1) {
    const query = new URLSearchParams({
      any_email: input.recipient,
      subject: input.subject,
      received_after: String(searchAfter),
      limit: String(RECONCILIATION.pageSize),
      fields: "include_headers",
    });
    if (cursor) query.set("page_token", cursor);
    const response = await nylasRequest<NylasMessageListResponse>(
      `/grants/${encodeURIComponent(input.grantId)}${NYLAS.messagePath}?${query}`,
    );
    const match = response.data.find((message) =>
      message.headers?.some(
        (header) =>
          header.name.toLowerCase() === NYLAS.jobHeader.toLowerCase() &&
          header.value === input.jobId,
      ),
    );
    if (match) return match;
    cursor = response.next_cursor;
    if (!cursor) return undefined;
  }
  throw new Error("Reconciliation search reached the page limit");
}
