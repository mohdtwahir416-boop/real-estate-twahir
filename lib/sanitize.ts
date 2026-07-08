/**
 * Input sanitization utilities.
 *
 * Strips dangerous HTML/script content from user-supplied strings to
 * prevent XSS vectors reaching the database or being rendered unsafely.
 *
 * We use a simple regex approach (no DOM / DOMPurify needed on the server).
 * For richer sanitization install `isomorphic-dompurify` or `sanitize-html`.
 */

/**
 * Remove all HTML tags from a string.
 * Returns an empty string for null/undefined input.
 */
export function stripHtml(input: string | null | undefined): string {
  if (!input) return "";
  return input
    .replace(/<[^>]*>/g, "") // strip tags
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#x27;/gi, "'")
    .trim();
}

/**
 * Sanitize a free-text field: strip HTML and limit length.
 */
export function sanitizeText(
  input: string | null | undefined,
  maxLength = 5000
): string {
  return stripHtml(input).slice(0, maxLength);
}

/**
 * Sanitize a short field (name, city, title, etc.).
 */
export function sanitizeShort(
  input: string | null | undefined,
  maxLength = 255
): string {
  return stripHtml(input).slice(0, maxLength);
}

/**
 * Validate that an email address looks valid.
 */
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Validate password strength: minimum 8 characters.
 */
export function isStrongPassword(password: string): boolean {
  return password.length >= 8;
}
