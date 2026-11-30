const REDACTED = "[REDACTED]";

const SENSITIVE_KEY_FRAGMENTS = [
  "pin",
  "token",
  "secret",
  "password",
  "authorization",
  "cookie",
  "email",
  "phone",
  "address",
  "typedname",
  "typed_name",
  "fieldvalues",
  "field_values",
  "clientname",
  "client_name",
];

const EXACT_SENSITIVE_KEYS = new Set(["name"]);

function isSensitiveKey(key: string): boolean {
  const lower = key.toLowerCase();
  if (EXACT_SENSITIVE_KEYS.has(lower)) {
    return true;
  }
  return SENSITIVE_KEY_FRAGMENTS.some((fragment) => lower.includes(fragment));
}

export function redactString(input: string): string {
  return input
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, REDACTED)
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, `Bearer ${REDACTED}`);
}

function sanitizeValue(value: unknown, depth = 0): unknown {
  if (depth > 4) {
    return "[MAX_DEPTH]";
  }
  if (value === null || value === undefined) {
    return value;
  }
  if (typeof value === "string") {
    return redactString(value);
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return value;
  }
  if (value instanceof Error) {
    return {
      name: value.name,
      message: redactString(value.message),
    };
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item, depth + 1));
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = isSensitiveKey(k) ? REDACTED : sanitizeValue(v, depth + 1);
    }
    return out;
  }
  return String(value);
}

export type LogLevel = "info" | "warn" | "error";

export function formatLogEntry(
  level: LogLevel,
  message: string,
  meta?: Record<string, unknown>,
): string {
  const entry: Record<string, unknown> = {
    ts: new Date().toISOString(),
    level,
    msg: redactString(message),
  };

  if (meta) {
    const sanitized = sanitizeValue(meta);
    if (sanitized && typeof sanitized === "object" && !Array.isArray(sanitized)) {
      entry.meta = sanitized;
    }
  }

  return JSON.stringify(entry);
}

export const logger = {
  info(message: string, meta?: Record<string, unknown>): void {
    console.info(formatLogEntry("info", message, meta));
  },
  warn(message: string, meta?: Record<string, unknown>): void {
    console.warn(formatLogEntry("warn", message, meta));
  },
  error(message: string, meta?: Record<string, unknown>): void {
    console.error(formatLogEntry("error", message, meta));
  },
};
