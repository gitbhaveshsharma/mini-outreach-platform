import { env } from "../../config/env.js";
import { nylasRequest } from "./client.js";
import { NYLAS } from "../../config/constants.js";
export function buildOAuthUrl(state: string): string {
  const query = new URLSearchParams({
    client_id: env.NYLAS_CLIENT_ID,
    redirect_uri: env.NYLAS_REDIRECT_URI,
    response_type: "code",
    access_type: "offline",
    state,
  });
  return `${env.NYLAS_API_URI}${NYLAS.apiVersionPath}${NYLAS.connectAuthPath}?${query}`;
}
export async function exchangeCode(
  code: string,
): Promise<{ grantId: string; email: string; provider: string }> {
  const result = await nylasRequest<{
    grant_id: string;
    email: string;
    provider: string;
  }>(NYLAS.connectTokenPath, {
    method: "POST",
    body: JSON.stringify({
      client_id: env.NYLAS_CLIENT_ID,
      client_secret: env.NYLAS_API_KEY,
      code,
      redirect_uri: env.NYLAS_REDIRECT_URI,
      grant_type: "authorization_code",
    }),
  });
  return {
    grantId: result.grant_id,
    email: result.email,
    provider: result.provider,
  };
}
export async function revokeGrant(grantId: string): Promise<void> {
  await nylasRequest(`/grants/${encodeURIComponent(grantId)}`, {
    method: "DELETE",
  });
}
