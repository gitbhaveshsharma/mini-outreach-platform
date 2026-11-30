import type { Request, Response } from "express";
import { randomUUID } from "node:crypto";
import { Mailbox } from "../../models/index.js";
import {
  buildOAuthUrl,
  exchangeCode,
  revokeGrant,
} from "../../integrations/nylas/oauth.js";
import {
  HTTP,
  OAUTH_CALLBACK,
  STATUS,
  PROVIDER,
  ERROR_CODE,
  MAILBOX_ACTION,
} from "../../config/constants.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/AppError.js";

type OAuthState = { userId: string; mailboxId?: string };
const oauthStates = new Map<string, OAuthState>();

export function getOAuthCallbackRedirect(
  status: string,
  reason?: string,
): string {
  const url = new URL(OAUTH_CALLBACK.mailboxPath, env.FRONTEND_URL);
  url.searchParams.set(OAUTH_CALLBACK.statusParameter, status);
  if (reason) url.searchParams.set(OAUTH_CALLBACK.reasonParameter, reason);
  return url.toString();
}
export async function listMailboxes(
  req: Request,
  res: Response,
): Promise<void> {
  res.json({
    success: true,
    data: await Mailbox.find({ userId: req.userId }).select("-nylasGrantId"),
  });
}
export async function connectUrl(req: Request, res: Response): Promise<void> {
  const mailboxId = req.query.mailboxId as string | undefined;
  if (mailboxId) {
    const mailbox = await Mailbox.findOne({
      _id: mailboxId,
      userId: req.userId,
    });
    if (!mailbox)
      throw new AppError(
        HTTP.notFound,
        ERROR_CODE.notFound,
        MAILBOX_ACTION.notFoundMessage,
      );
    if (mailbox.status !== STATUS.mailbox.disconnected)
      throw new AppError(
        HTTP.conflict,
        ERROR_CODE.mailboxReconnectNotAllowed,
        MAILBOX_ACTION.reconnectNotAllowedMessage,
      );
  }
  const state = randomUUID();
  oauthStates.set(state, { userId: req.userId as string, mailboxId });
  res.json({ success: true, data: { url: buildOAuthUrl(state) } });
}
export const oauthCallback = asyncHandler(
  async (req: Request, res: Response) => {
    const state = req.query.state as string;
    const oauthState = oauthStates.get(state);
    if (!oauthState || typeof req.query.code !== "string")
      return void res.redirect(
        HTTP.found,
        getOAuthCallbackRedirect(
          OAUTH_CALLBACK.error,
          OAUTH_CALLBACK.invalidState,
        ),
      );
    try {
      oauthStates.delete(state);
      const result = await exchangeCode(req.query.code);
      await Mailbox.findOneAndUpdate(
        oauthState.mailboxId
          ? { _id: oauthState.mailboxId, userId: oauthState.userId }
          : { userId: oauthState.userId, nylasGrantId: result.grantId },
        {
          userId: oauthState.userId,
          nylasGrantId: result.grantId,
          email: result.email,
          provider: result.provider || PROVIDER.nylas,
          status: STATUS.mailbox.connected,
          connectedAt: new Date(),
        },
        { upsert: true, new: true },
      );
      res.redirect(
        HTTP.found,
        getOAuthCallbackRedirect(OAUTH_CALLBACK.connected),
      );
    } catch {
      res.redirect(
        HTTP.found,
        getOAuthCallbackRedirect(
          OAUTH_CALLBACK.error,
          OAUTH_CALLBACK.connectionFailed,
        ),
      );
    }
  },
);
export async function disconnectMailbox(
  req: Request,
  res: Response,
): Promise<void> {
  const mailbox = await Mailbox.findOne({
    _id: req.params.id,
    userId: req.userId,
  });
  if (!mailbox)
    return void res.status(404).json({
      success: false,
      error: { code: "NOT_FOUND", message: "Mailbox not found" },
    });
  if (mailbox.status === STATUS.mailbox.disconnected) {
    await mailbox.deleteOne();
    return void res.json({ success: true, data: { deleted: true } });
  }
  await revokeGrant(mailbox.nylasGrantId as string);
  mailbox.status = STATUS.mailbox.disconnected;
  await mailbox.save();
  res.json({ success: true, data: { disconnected: true } });
}
