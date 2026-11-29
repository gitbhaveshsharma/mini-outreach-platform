import { REPLY_PARSER } from "../../config/constants.js";

const decodeHtmlEntity = (entity: string): string => {
  const known =
    REPLY_PARSER.entityValues[
      entity.toLowerCase() as keyof typeof REPLY_PARSER.entityValues
    ];
  if (known) return known;
  const numeric = entity.slice(2, -1);
  const codePoint = numeric.toLowerCase().startsWith("x")
    ? Number.parseInt(numeric.slice(1), 16)
    : Number.parseInt(numeric, 10);
  return Number.isNaN(codePoint) ? entity : String.fromCodePoint(codePoint);
};

export const htmlToText = (body: string): string =>
  body
    .replace(REPLY_PARSER.htmlBlockquotePattern, "")
    .replace(REPLY_PARSER.htmlGmailQuotePattern, "")
    .replace(REPLY_PARSER.htmlLineBreakPattern, "\n")
    .replace(REPLY_PARSER.htmlBlockElementPattern, "\n")
    .replace(REPLY_PARSER.htmlTagPattern, "")
    .replace(REPLY_PARSER.htmlEntityPattern, decodeHtmlEntity);

const bodyToText = (body: string): string =>
  REPLY_PARSER.htmlDetectionPattern.test(body) ? htmlToText(body) : body;

const isOutlookHeader = (lines: string[], index: number): boolean => {
  const fields = lines
    .slice(index, index + REPLY_PARSER.outlookHeaderLookaheadLines)
    .map((line) =>
      line.match(REPLY_PARSER.outlookHeaderPattern)?.[1]?.toLowerCase(),
    )
    .filter((field): field is string => Boolean(field));
  return REPLY_PARSER.outlookHeaderRequiredFields.every((field) =>
    fields.includes(field),
  );
};

const isReplyIntro = (lines: string[], index: number): boolean => {
  const line = lines[index];
  if (REPLY_PARSER.replyIntroPatterns.some((pattern) => pattern.test(line)))
    return true;
  const wrapped = lines
    .slice(index, index + REPLY_PARSER.replyIntroLookaheadLines)
    .join(" ");
  return REPLY_PARSER.replyIntroWrappedPattern.test(wrapped);
};

export const stripQuotedText = (body: string): string => {
  const originalText = bodyToText(body)
    .replace(REPLY_PARSER.lineEndingPattern, "\n")
    .trim();
  const keptLines: string[] = [];
  const lines = originalText
    .split(REPLY_PARSER.outlookHeaderBlockPattern, 1)[0]
    .split("\n");
  for (const [index, line] of lines.entries()) {
    if (REPLY_PARSER.trailerPatterns.some((pattern) => pattern.test(line)))
      break;
    if (isOutlookHeader(lines, index) || isReplyIntro(lines, index)) break;
    if (!REPLY_PARSER.quotedLinePattern.test(line)) keptLines.push(line);
  }
  const stripped = keptLines
    .join("\n")
    .replace(REPLY_PARSER.excessBlankLinesPattern, "\n\n")
    .trim();
  return stripped || originalText;
};
