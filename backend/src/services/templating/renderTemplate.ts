import { logger } from "../../utils/logger.js";

export interface TemplateValues {
  firstName: string;
  lastName: string;
  email: string;
  company: string;
  title: string;
}
export function renderTemplate(
  template: string,
  values: TemplateValues,
): string {
  return template.replace(
    /\{\{\s*([a-zA-Z]+)\s*\}\}/g,
    (_match, key: string) => {
      const value = values[key as keyof TemplateValues];
      if (!value)
        logger.warn({ variable: key }, "Template variable is missing");
      return value ?? "";
    },
  );
}
