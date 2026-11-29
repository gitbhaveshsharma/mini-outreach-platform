import { CLASSIFICATION, CLASSIFIED_BY } from "../../config/constants.js";
export interface ClassifierInput {
  body: string;
  subject?: string;
  headers?: Record<string, string>;
}
export function ruleClassify(input: ClassifierInput): {
  classification: string;
  classifiedBy: string;
} {
  const text = `${input.subject ?? ""} ${input.body}`.toLowerCase();
  const headers = Object.fromEntries(
    Object.entries(input.headers ?? {}).map(([key, value]) => [
      key.toLowerCase(),
      value.toLowerCase(),
    ]),
  );
  if (
    (headers["auto-submitted"] && headers["auto-submitted"] !== "no") ||
    headers["x-autoreply"] ||
    headers["x-autorespond"]
  )
    return {
      classification: CLASSIFICATION.ooo,
      classifiedBy: CLASSIFIED_BY.rule,
    };
  if (
    /out of office|automatic reply|auto(?:matic)?[- ]reply|away from (?:the )?office|on leave|vacation responder/.test(
      text,
    )
  )
    return {
      classification: CLASSIFICATION.ooo,
      classifiedBy: CLASSIFIED_BY.rule,
    };
  if (
    /not interested|remove me|unsubscribe|stop emailing|do not contact|don't contact|no thanks|not a fit/.test(
      text,
    )
  )
    return {
      classification: CLASSIFICATION.notInterested,
      classifiedBy: CLASSIFIED_BY.rule,
    };
  if (
    /interested|schedule|book (?:a )?call|quick call|let's talk|lets talk|send (?:me )?(?:more )?info|pricing|available (?:on|next)|sounds good|happy to/.test(
      text,
    )
  )
    return {
      classification: CLASSIFICATION.interested,
      classifiedBy: CLASSIFIED_BY.rule,
    };
  return {
    classification: CLASSIFICATION.other,
    classifiedBy: CLASSIFIED_BY.rule,
  };
}
