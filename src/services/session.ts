import "server-only";

import { SessionType, UserDataAndAccessToken } from "@/types/auth";
import { createHash } from "crypto";
import { EncryptJWT, jwtDecrypt } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextRequest, NextResponse } from "next/server";
import { cache } from "react";
import { env } from "../../env";

const EXPIRY_TIME = process.env.NODE_ENV === "development" ? 3600 : 1800;

const LOGIN_PATH = "/sign-in";

const SESSION_COOKIE_NAME = env.SESSION_COOKIE_NAME;

// A256GCM direct encryption requires exactly 32 bytes; hash SECRET_KEY down to that size.
const key = createHash("sha256").update(env.SECRET_KEY).digest();

const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
} as const;

// ------------------------------------------------------------
// Cookie chunking
//
// The encrypted session (qeitSid + user data) may routinely
// exceeds the ~4096 byte per-cookie limit browsers enforce, which makes them
// silently drop the Set-Cookie header. Split the value across numbered
// cookies on write, and reassemble them on read. This is the single place
// both writers (setCookie/refreshSession) and readers (getSession/
// updateSession) go through, so there's one source of truth for the format.
// ------------------------------------------------------------

const MAX_COOKIE_CHUNK_SIZE = 3500;
const MAX_COOKIE_CHUNKS = 10;

type CookieReader = {
  get(name: string): { value: string } | undefined;
};

type CookieWriter = {
  set(name: string, value: string, options?: Record<string, unknown>): void;
};

function chunkCookieName(base: string, index: number): string {
  return index === 0 ? base : `${base}.${index}`;
}

function writeChunkedCookie(
  store: CookieWriter,
  name: string,
  value: string,
  options: Record<string, unknown>,
) {
  const chunks: string[] = [];
  for (let i = 0; i < value.length; i += MAX_COOKIE_CHUNK_SIZE) {
    chunks.push(value.slice(i, i + MAX_COOKIE_CHUNK_SIZE));
  }

  chunks.forEach((chunk, index) => {
    store.set(chunkCookieName(name, index), chunk, options);
  });

  // Clear any leftover chunks from a previous, larger session value.
  for (let index = chunks.length; index < MAX_COOKIE_CHUNKS; index++) {
    store.set(chunkCookieName(name, index), "", {
      ...options,
      expires: new Date(0),
    });
  }
}

function readChunkedCookie(store: CookieReader, name: string): string | null {
  let combined = "";

  for (let index = 0; index < MAX_COOKIE_CHUNKS; index++) {
    const chunk = store.get(chunkCookieName(name, index))?.value;
    if (!chunk) break;
    combined += chunk;
  }

  return combined.length > 0 ? combined : null;
}

export async function encrypt(payload: {
  userData: UserDataAndAccessToken;
  expires: Date;
}) {
  return await new EncryptJWT(payload)
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setIssuedAt()
    .setExpirationTime(`${EXPIRY_TIME} sec from now`)
    .encrypt(key);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function decrypt(input: string): Promise<any> {
  try {
    const { payload } = await jwtDecrypt(input, key);
    return payload;
  } catch {
    return null;
  }
}

//qeit_sid cookie management functions
// the value is derived from the backend response set-cookie and  store in request-scoped memory so signinAction can read it immediately

const getRequestSid = cache<() => { value: string }>(() => ({ value: "" }));

export async function setBackendQeitSid(qeitSid: string) {
  getRequestSid().value = qeitSid;
}

// export function getBackendQeitSid(): string {
//   console.log("the value>>", getRequestSid().value);
//   return getRequestSid().value;
// }

const sidStore = new WeakMap<object, string>();

export function bindBackendQeitSid(target: object, qeitSid: string) {
  sidStore.set(target, qeitSid);
}

export function getBackendQeitSid(target: object): string {
  return sidStore.get(target) ?? "";
}

export async function setCookie(userData: UserDataAndAccessToken) {
  const rawExpiry = userData.user.session.absoluteExpiresAt;
  const parsedDate = rawExpiry ? new Date(rawExpiry) : null;

  const expires =
    parsedDate && !Number.isNaN(parsedDate.getTime())
      ? parsedDate
      : new Date(Date.now() + EXPIRY_TIME * 1000);

  const session = await encrypt({ userData, expires });

  const cookieStore = await cookies();

  writeChunkedCookie(cookieStore, SESSION_COOKIE_NAME, session, {
    ...sessionCookieOptions,
    expires,
  });
}

export async function getSession(): Promise<SessionType | null> {
  const cookieStore = await cookies();

  const session = readChunkedCookie(cookieStore, SESSION_COOKIE_NAME);
  if (!session) return null;
  return await decrypt(session);
}

export async function getSessionUser() {
  const session = await getSession();
  if (!session?.userData) {
    return redirect(LOGIN_PATH);
  }

  return session.userData.user;
}

async function refreshSession(session: SessionType, request: NextRequest) {
  session.expires = new Date(Date.now() + EXPIRY_TIME * 1000);

  const response = NextResponse.next();

  writeChunkedCookie(
    response.cookies,
    SESSION_COOKIE_NAME,
    await encrypt(session),
    {
      ...sessionCookieOptions,
      expires: session.expires,
    },
  );

  return response;
}

export async function updateSession(request: NextRequest) {
  // next/headers cookies() isn't valid inside Proxy; read straight off the request instead.
  const sessionCookie = readChunkedCookie(request.cookies, SESSION_COOKIE_NAME);
  const session: SessionType | null = sessionCookie
    ? await decrypt(sessionCookie)
    : null;

  const path = request.nextUrl.pathname;

  const isSignIn = path === LOGIN_PATH;
  const isAuthPage = isSignIn;

  // ----------------------------------------
  // 1. Unauthenticated session
  // ----------------------------------------

  if (!session) {
    // Allow unauthenticated users to access
    // sign-in and sign-up pages.
    if (isAuthPage) {
      return NextResponse.next();
    }

    // Everything else requires authentication.
    return NextResponse.redirect(
      new URL(
        `${LOGIN_PATH}?redirect=${encodeURIComponent(path)}`,
        request.url,
      ),
    );
  }

  // ----------------------------------------
  // 2. Authenticated session
  // ----------------------------------------

  // Authenticated users shouldn't be able to
  // access sign-in/sign-up pages.
  if (isAuthPage) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // ----------------------------------------
  // 3. Normal authenticated request
  // ----------------------------------------

  // User is authenticated and accessing a
  // normal application page.
  return refreshSession(session, request);
}

export async function clearAuthCookies() {
  const cookieStore = await cookies();

  writeChunkedCookie(cookieStore, SESSION_COOKIE_NAME, "", {
    ...sessionCookieOptions,
    expires: new Date(0),
  });
}
