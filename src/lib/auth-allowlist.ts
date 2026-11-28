/**
 * Parses the comma-separated `ALLOWED_EMAILS` env value into normalized lowercase emails.
 */
export function parseAllowedEmails(raw: string | undefined): Set<string> {
  if (!raw) {
    return new Set();
  }

  const emails = raw
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => entry.length > 0);

  return new Set(emails);
}

/**
 * Checks whether an email address is on the founders allow-list (D-021).
 * Empty or missing allow-lists always deny access.
 */
export function isEmailAllowed(
  email: string | null | undefined,
  allowedEmailsRaw: string | undefined = process.env.ALLOWED_EMAILS,
): boolean {
  if (!email) {
    return false;
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) {
    return false;
  }

  const allowList = parseAllowedEmails(allowedEmailsRaw);
  return allowList.has(normalizedEmail);
}
