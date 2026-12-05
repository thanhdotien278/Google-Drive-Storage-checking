import { FAQ_HTML, LANDING_HTML, PRIVACY_HTML } from "./pages.js";

export const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";

const GOOGLE_TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const MAX_BODY_BYTES = 8_192;

export interface BrokerEnv {
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
}

interface GoogleTokenErrorBody {
  error?: string;
  error_description?: string;
}

interface GoogleTokenSuccessBody {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function htmlResponse(html: string, status = 200): Response {
  return new Response(html, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}

function logInfo(event: string, route: string, status: number): void {
  console.log(JSON.stringify({ event, route, status }));
}

function logError(event: string, route: string, status: number, message: string): void {
  console.error(JSON.stringify({ event, route, status, message }));
}

/**
 * Allow only explicit IPv4 loopback `/oauth2callback` URIs with an explicit port.
 */
export function isAllowedLoopbackRedirectUri(uri: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(uri);
  } catch {
    return false;
  }

  if (parsed.protocol !== "http:" || parsed.hostname !== "127.0.0.1") {
    return false;
  }
  if (parsed.username !== "" || parsed.password !== "") {
    return false;
  }
  if (!parsed.port || !/^\d+$/.test(parsed.port)) {
    return false;
  }
  const port = Number(parsed.port);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return false;
  }
  if (parsed.pathname !== "/oauth2callback") {
    return false;
  }
  if (parsed.search !== "" || parsed.hash !== "") {
    return false;
  }
  return true;
}

class PayloadTooLargeError extends Error {
  constructor() {
    super("Request body exceeds maximum allowed size.");
  }
}

class InvalidJsonError extends Error {
  constructor() {
    super("Request body must be valid JSON.");
  }
}

async function readBoundedJson(request: Request): Promise<Record<string, unknown>> {
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader !== null) {
    const contentLength = Number(contentLengthHeader);
    if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
      throw new PayloadTooLargeError();
    }
  }

  if (!request.body) {
    throw new InvalidJsonError();
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;

    totalBytes += value.byteLength;
    if (totalBytes > MAX_BODY_BYTES) {
      await reader.cancel();
      throw new PayloadTooLargeError();
    }
    chunks.push(value);
  }

  const combined = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder().decode(combined));
  } catch {
    throw new InvalidJsonError();
  }

  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new InvalidJsonError();
  }

  return parsed as Record<string, unknown>;
}

function isNonEmptyString(value: unknown, minLen: number, maxLen: number): value is string {
  return (
    typeof value === "string" &&
    value.length >= minLen &&
    value.length <= maxLen
  );
}

async function parseJsonOrErrorResponse(
  request: Request,
  route: string
): Promise<{ body: Record<string, unknown> } | { errorResponse: Response }> {
  try {
    const body = await readBoundedJson(request);
    return { body };
  } catch (err) {
    if (err instanceof PayloadTooLargeError) {
      logInfo("payload_too_large", route, 413);
      return {
        errorResponse: jsonResponse(
          { error: "payload_too_large", error_description: err.message },
          413
        ),
      };
    }
    logInfo("invalid_json", route, 400);
    return {
      errorResponse: jsonResponse(
        { error: "invalid_request", error_description: "Request body must be a valid JSON object." },
        400
      ),
    };
  }
}

async function callGoogleTokenEndpoint(
  params: URLSearchParams,
  fetchFn: typeof fetch
): Promise<{ ok: boolean; status: number; data: GoogleTokenSuccessBody & GoogleTokenErrorBody }> {
  const res = await fetchFn(GOOGLE_TOKEN_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString(),
    signal: AbortSignal.timeout(15_000),
  });

  let data: GoogleTokenSuccessBody & GoogleTokenErrorBody = {};
  try {
    data = (await res.json()) as GoogleTokenSuccessBody & GoogleTokenErrorBody;
  } catch {
    data = { error: "invalid_upstream_response", error_description: res.statusText };
  }

  return { ok: res.ok, status: res.status, data };
}

function normalizeUpstreamErrorStatus(status: number): number {
  return status >= 400 && status <= 599 ? status : 502;
}

/**
 * Stateless OAuth Broker handler holding only GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET.
 * Never persists or logs authorization codes, PKCE verifiers, or user tokens.
 */
export async function handleBrokerRequest(
  request: Request,
  env: BrokerEnv,
  fetchFn: typeof fetch = fetch
): Promise<Response> {
  const url = new URL(request.url);
  const route = url.pathname;
  const method = request.method.toUpperCase();

  if (route === "/" || route === "/privacy" || route === "/faq") {
    if (method !== "GET" && method !== "HEAD") {
      return jsonResponse({ error: "method_not_allowed" }, 405);
    }
    const event =
      route === "/" ? "landing_page" : route === "/privacy" ? "privacy_page" : "faq_page";
    logInfo(event, route, 200);
    const html =
      route === "/" ? LANDING_HTML : route === "/privacy" ? PRIVACY_HTML : FAQ_HTML;
    return method === "HEAD"
      ? new Response(null, {
          status: 200,
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "public, max-age=300",
          },
        })
      : htmlResponse(html, 200);
  }

  if (route === "/health") {
    if (method !== "GET" && method !== "HEAD") {
      return jsonResponse({ error: "method_not_allowed" }, 405);
    }
    logInfo("health_check", route, 200);
    return method === "HEAD"
      ? new Response(null, {
          status: 200,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store",
          },
        })
      : jsonResponse({ ok: true }, 200);
  }

  if (
    route !== "/oauth/config" &&
    route !== "/oauth/exchange" &&
    route !== "/oauth/refresh"
  ) {
    return jsonResponse({ error: "not_found" }, 404);
  }

  if (
    (route === "/oauth/config" && method !== "GET") ||
    ((route === "/oauth/exchange" || route === "/oauth/refresh") && method !== "POST")
  ) {
    return jsonResponse({ error: "method_not_allowed" }, 405);
  }

  const clientId = env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    logError("broker_misconfigured", route, 500, "Missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET.");
    return jsonResponse(
      {
        error: "broker_misconfigured",
        error_description: "Broker missing Google OAuth credentials.",
      },
      500
    );
  }

  if (route === "/oauth/config") {
    logInfo("oauth_config", route, 200);
    return jsonResponse({ clientId, scope: DRIVE_SCOPE }, 200);
  }

  const parsed = await parseJsonOrErrorResponse(request, route);
  if ("errorResponse" in parsed) {
    return parsed.errorResponse;
  }

  if (route === "/oauth/exchange") {
    const { code, codeVerifier, redirectUri } = parsed.body;

    if (!isNonEmptyString(code, 1, 2048)) {
      logInfo("invalid_exchange_request", route, 400);
      return jsonResponse(
        { error: "invalid_request", error_description: "Missing or invalid `code`." },
        400
      );
    }
    if (!isNonEmptyString(codeVerifier, 43, 128)) {
      logInfo("invalid_exchange_request", route, 400);
      return jsonResponse(
        { error: "invalid_request", error_description: "Missing or invalid `codeVerifier`." },
        400
      );
    }
    if (typeof redirectUri !== "string" || !isAllowedLoopbackRedirectUri(redirectUri)) {
      logInfo("invalid_redirect_uri", route, 400);
      return jsonResponse(
        {
          error: "invalid_request",
          error_description: "`redirectUri` must be an http://127.0.0.1:<port>/oauth2callback URI.",
        },
        400
      );
    }

    const upstream = await callGoogleTokenEndpoint(
      new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        code_verifier: codeVerifier,
        grant_type: "authorization_code",
      }),
      fetchFn
    );

    if (!upstream.ok) {
      const status = normalizeUpstreamErrorStatus(upstream.status);
      logInfo("oauth_exchange_upstream_error", route, status);
      return jsonResponse(
        {
          error: upstream.data.error ?? "oauth_error",
          error_description: upstream.data.error_description ?? "Google token exchange failed.",
        },
        status
      );
    }

    if (!upstream.data.access_token || !upstream.data.refresh_token) {
      logError("missing_token", route, 502, "Google response missing access_token or refresh_token.");
      return jsonResponse(
        {
          error: "missing_token",
          error_description: "Google did not return access_token and refresh_token.",
        },
        502
      );
    }

    logInfo("oauth_exchange_ok", route, 200);
    return jsonResponse(
      {
        accessToken: upstream.data.access_token,
        refreshToken: upstream.data.refresh_token,
        expiresIn: upstream.data.expires_in ?? 3600,
      },
      200
    );
  }

  // POST /oauth/refresh
  const { refreshToken } = parsed.body;
  if (!isNonEmptyString(refreshToken, 1, 2048)) {
    logInfo("invalid_refresh_request", route, 400);
    return jsonResponse(
      { error: "invalid_request", error_description: "Missing or invalid `refreshToken`." },
      400
    );
  }

  const upstream = await callGoogleTokenEndpoint(
    new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
    fetchFn
  );

  if (!upstream.ok) {
    const status = normalizeUpstreamErrorStatus(upstream.status);
    logInfo("oauth_refresh_upstream_error", route, status);
    return jsonResponse(
      {
        error: upstream.data.error ?? "oauth_error",
        error_description: upstream.data.error_description ?? "Google token refresh failed.",
      },
      status
    );
  }

  if (!upstream.data.access_token) {
    logError("missing_token", route, 502, "Google response missing access_token.");
    return jsonResponse(
      {
        error: "missing_token",
        error_description: "Google did not return access_token.",
      },
      502
    );
  }

  logInfo("oauth_refresh_ok", route, 200);
  return jsonResponse(
    {
      accessToken: upstream.data.access_token,
      expiresIn: upstream.data.expires_in ?? 3600,
    },
    200
  );
}

export default {
  async fetch(request: Request, env: BrokerEnv): Promise<Response> {
    return handleBrokerRequest(request, env);
  },
};
