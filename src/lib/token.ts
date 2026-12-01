// Tokens are 32 random bytes, base64url-encoded without padding (see admin.generate_token).
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

/**
 * Reads the access token from the URL fragment (`/#<token>`).
 * The fragment is never sent to the web server, so tokens stay out of Vercel's access logs.
 */
export function readTokenFromUrl(): string | null {
  const token = window.location.hash.slice(1);
  return TOKEN_PATTERN.test(token) ? token : null;
}
