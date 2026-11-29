import { nylasRequest } from "./client.js";
import type { NylasSendResponse } from "./types.js";
import { NYLAS } from "../../config/constants.js";
export async function sendMessage(input: {
  grantId: string;
  to: string;
  subject: string;
  body: string;
  previousMessageId?: string;
  jobId: string;
}): Promise<NylasSendResponse["data"]> {
  const response = await nylasRequest<NylasSendResponse>(
    `/grants/${encodeURIComponent(input.grantId)}${NYLAS.sendMessagePath}`,
    {
      method: "POST",
      headers: { "Idempotency-Key": input.jobId },
      body: JSON.stringify({
        to: [{ email: input.to }],
        subject: input.subject,
        body: input.body,
        is_plaintext: true,
        ...(input.previousMessageId
          ? { reply_to_message_id: input.previousMessageId }
          : {}),
        custom_headers: [{ name: NYLAS.jobHeader, value: input.jobId }],
      }),
    },
  );
  return response.data;
}
