import { randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);
const SCRYPT_KEY_LENGTH = 64;
const PIN_INPUT_REGEX = /^\d{4,6}$/;

export function generatePortalToken(): string {
  return randomBytes(32).toString("base64url");
}

export function generatePortalPin(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export async function hashPortalPin(pin: string): Promise<string> {
  if (!PIN_INPUT_REGEX.test(pin)) {
    throw new Error("Portal PIN must be 4 to 6 digits.");
  }
  const salt = randomBytes(16).toString("hex");
  const derivedKey = (await scryptAsync(pin, salt, SCRYPT_KEY_LENGTH)) as Buffer;
  return `scrypt:${salt}:${derivedKey.toString("hex")}`;
}

export async function verifyPortalPin(pin: string, storedHash: string): Promise<boolean> {
  if (!PIN_INPUT_REGEX.test(pin)) {
    return false;
  }

  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") {
    return false;
  }

  const [, salt, hexDigest] = parts;
  if (!salt || !hexDigest) {
    return false;
  }

  let expectedBuffer: Buffer;
  try {
    expectedBuffer = Buffer.from(hexDigest, "hex");
  } catch {
    return false;
  }

  if (expectedBuffer.length !== SCRYPT_KEY_LENGTH) {
    return false;
  }

  const actualBuffer = (await scryptAsync(pin, salt, SCRYPT_KEY_LENGTH)) as Buffer;
  if (actualBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return timingSafeEqual(actualBuffer, expectedBuffer);
}
