import type { IncomingMessage, ServerResponse } from "node:http";
export function captureRawBody(
  req: IncomingMessage,
  _res: ServerResponse,
  buffer: Buffer,
): void {
  (req as IncomingMessage & { rawBody?: Buffer }).rawBody = Buffer.from(buffer);
}
