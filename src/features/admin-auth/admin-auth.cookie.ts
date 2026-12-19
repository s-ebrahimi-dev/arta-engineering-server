import type { Request, CookieOptions } from "express";

export const ADMIN_SESSION_COOKIE_NAME = "arta_admin_session";

export const ADMIN_SESSION_COOKIE_OPTIONS: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/api",
};

// Read Admin Session Cookie
export function getAdminSessionToken(req: Request): string | null {
  const cookieHeader = req.headers.cookie;

  if (!cookieHeader) return null;

  const matchingCookies = cookieHeader
    .split(";")
    .map((cookie) => {
      const separatorIndex = cookie.indexOf("=");

      if (separatorIndex === -1) return null;

      return {
        name: cookie.slice(0, separatorIndex).trim(),
        value: cookie.slice(separatorIndex + 1).trim(),
      };
    })
    .filter(
      (cookie) => cookie !== null && cookie.name === ADMIN_SESSION_COOKIE_NAME,
    );

  // Reject ambiguous duplicate session cookies.
  if (matchingCookies.length !== 1) {
    return null;
  }

  return matchingCookies[0]?.value ?? null;
}
