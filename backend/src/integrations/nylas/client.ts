import { env } from "../../config/env.js";
import { AppError } from "../../utils/AppError.js";
import { ERROR_CODE, HTTP, NYLAS } from "../../config/constants.js";
export async function nylasRequest<T>(
  path: string,
  init: RequestInit = {},
  token = env.NYLAS_API_KEY,
): Promise<T> {
  if (!token)
    throw new AppError(
      HTTP.badRequest,
      ERROR_CODE.nylas,
      "Nylas is not configured",
    );
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), env.NYLAS_TIMEOUT_MS);
  try {
    const response = await fetch(
      `${env.NYLAS_API_URI}${NYLAS.apiVersionPath}${path}`,
      {
        ...init,
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          ...init.headers,
        },
      },
    );
    const body = (await response.json().catch(() => ({}))) as {
      error?: { message?: string };
      message?: string;
    };
    if (!response.ok)
      throw new AppError(
        response.status,
        ERROR_CODE.nylas,
        body.error?.message ?? body.message ?? "Nylas request failed",
      );
    return body as T;
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      HTTP.internal,
      ERROR_CODE.nylas,
      "Nylas request failed or timed out",
    );
  } finally {
    clearTimeout(timeout);
  }
}
