/**
 * Input validation and sanitization utilities
 */

export function sanitizeString(
  input: string | null | undefined,
  maxLength?: number
): string | null {
  if (!input) return null;

  // Remove potentially dangerous characters
  let sanitized = input.trim();

  // Remove script tags and other HTML
  sanitized = sanitized.replace(
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    ""
  );
  sanitized = sanitized.replace(/<[^>]+>/g, "");

  // Limit length if specified
  if (maxLength && sanitized.length > maxLength) {
    sanitized = sanitized.substring(0, maxLength);
  }

  return sanitized || null;
}

export function validateEmail(email: string): boolean {
  if (!email || typeof email !== "string") return false;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim()) && email.length <= 255;
}

export function validatePassword(password: string): {
  valid: boolean;
  error?: string;
} {
  if (!password || typeof password !== "string") {
    return { valid: false, error: "Password is required" };
  }
  if (password.length < 8) {
    return {
      valid: false,
      error: "Password must be at least 8 characters long",
    };
  }
  if (password.length > 128) {
    return { valid: false, error: "Password must be less than 128 characters" };
  }
  return { valid: true };
}

export function validateURL(url: string | null | undefined): boolean {
  if (!url) return true; // Optional field
  try {
    const parsed = new URL(url);
    return ["http:", "https:"].includes(parsed.protocol);
  } catch {
    return false;
  }
}

export function sanitizeURL(url: string | null | undefined): string | null {
  if (!url) return null;
  const sanitized = url.trim();
  if (!validateURL(sanitized)) return null;
  return sanitized;
}

export function validateUserId(userId: string): boolean {
  if (!userId || typeof userId !== "string") return false;
  // CUID format validation (basic check)
  return /^c[a-z0-9]{24}$/.test(userId);
}

export function sanitizeSearchQuery(query: string): string {
  if (!query || typeof query !== "string") return "";
  // Remove special characters that could be used for injection
  return query
    .trim()
    .replace(/[<>'"&]/g, "")
    .substring(0, 100);
}
