import { sha256 } from "@noble/hashes/sha2.js";

const encoder = new TextEncoder();
const toBytes = (value: string | Uint8Array) => (typeof value === "string" ? encoder.encode(value) : value);
const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
const base64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const encode = (bytes: Uint8Array, encoding?: string) => (encoding === "hex" ? hex(bytes) : encoding === "base64url" ? base64url(bytes) : btoa(String.fromCharCode(...bytes)));

/** The parts of node:crypto the server code uses, for the browser demo. */
export const createHash = (algorithm: string) => {
  if (algorithm !== "sha256") throw new Error(`createHash(${algorithm}) is not available in the demo`);
  const parts: Uint8Array[] = [];
  const hasher = {
    update(value: string | Uint8Array) {
      parts.push(toBytes(value));
      return hasher;
    },
    digest(encoding?: string) {
      const all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
      let offset = 0;
      for (const p of parts) {
        all.set(p, offset);
        offset += p.length;
      }
      return encode(sha256(all), encoding);
    },
  };
  return hasher;
};
export const randomBytes = (size: number) => {
  const bytes = crypto.getRandomValues(new Uint8Array(size));
  return { toString: (encoding?: string) => encode(bytes, encoding) };
};
export const randomUUID = () => crypto.randomUUID();
export default { createHash, randomBytes, randomUUID };
