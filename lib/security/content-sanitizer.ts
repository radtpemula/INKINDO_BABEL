import sanitizeHtml from "sanitize-html";
import {
  CONTENT_MARKER_V1_HTML,
  encodeArticleContent,
  parseArticleContent,
  UnsupportedContentFormatError,
} from "./content-format";
import { SANITIZER_OPTIONS } from "./sanitizer-config";

export { isValidNewsUploadImagePath } from "./image-path";
export {
  INDENT_CLASSES,
  ALLOWED_RICH_TEXT_TAGS,
  ALLOWED_RICH_TEXT_CLASSES,
  SANITIZER_OPTIONS,
} from "./sanitizer-config";

export function sanitizeNewsHtml(dirtyHtml: string): string {
  if (!dirtyHtml || typeof dirtyHtml !== "string") {
    return "";
  }
  return sanitizeHtml(dirtyHtml, SANITIZER_OPTIONS).trim();
}

export function sanitizeArticleContent(input: string): string {
  if (!input || typeof input !== "string") {
    return "";
  }

  const parsed = parseArticleContent(input);
  if (!parsed.isRichText) {
    return input;
  }

  if (!parsed.isSupported) {
    throw new UnsupportedContentFormatError(
      parsed.error || `Format konten tidak didukung: v${parsed.version}:${parsed.formatIdentifier}`,
      parsed.version,
      parsed.formatIdentifier
    );
  }

  if (parsed.format === "html" && parsed.version === 1) {
    const cleanHtml = sanitizeNewsHtml(parsed.body);
    return encodeArticleContent(cleanHtml, CONTENT_MARKER_V1_HTML);
  }

  throw new UnsupportedContentFormatError(
    `Format konten tidak didukung: v${parsed.version}:${parsed.formatIdentifier}`,
    parsed.version,
    parsed.formatIdentifier
  );
}
