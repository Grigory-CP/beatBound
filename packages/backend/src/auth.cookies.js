export const ACCESS_COOKIE = "bb_access";
export const REFRESH_COOKIE = "bb_refresh";

const REFRESH_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

export function sessionCookieOptions(nodeEnv = process.env.NODE_ENV) {
  const isProd = nodeEnv === "production";
  return {
    httpOnly: true,
    sameSite: isProd ? "none" : "lax",
    secure: isProd,
    path: "/"
  };
}

export function setAuthCookies(res, session) {
  const options = sessionCookieOptions();
  res.cookie(ACCESS_COOKIE, session.access_token, {
    ...options,
    maxAge: session.expires_in * 1000
  });
  res.cookie(REFRESH_COOKIE, session.refresh_token, {
    ...options,
    maxAge: REFRESH_MAX_AGE_MS
  });
}

export function clearAuthCookies(res) {
  const options = sessionCookieOptions();
  res.clearCookie(ACCESS_COOKIE, options);
  res.clearCookie(REFRESH_COOKIE, options);
}
