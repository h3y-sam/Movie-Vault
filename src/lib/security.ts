/**
 * Security utilities for input sanitization and XSS prevention.
 */

/**
 * Escapes special HTML characters to prevent XSS injection in user inputs.
 */
export function sanitizeText(input: string, maxLength = 500): string {
  if (typeof input !== 'string') return '';

  const trimmed = input.slice(0, maxLength).trim();
  
  return trimmed
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
}

/**
 * Validates request payload sizes to prevent Denial of Service (DoS) via huge JSON bodies.
 */
export function validatePayloadSize(bodyText: string, maxBytes = 10 * 1024): boolean {
  if (!bodyText) return true;
  return Buffer.byteLength(bodyText, 'utf8') <= maxBytes;
}
