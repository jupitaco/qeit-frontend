import { createHash, randomBytes } from "./crypto";

/**
 * The installed QEIT stores passwords as Argon2id hashes. This browser demo, whose data never
 * leaves the viewer's own browser, uses a salted SHA-256 instead.
 */
export const hash = async (password: string) => {
  const salt = randomBytes(12).toString("hex");
  return `demo$${salt}$${createHash("sha256").update(`${salt}:${password}`).digest("hex")}`;
};
export const verify = async (stored: string, password: string) => {
  const [, salt, digest] = stored.split("$");
  return createHash("sha256").update(`${salt}:${password}`).digest("hex") === digest;
};
