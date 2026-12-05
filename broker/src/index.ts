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

const LANDING_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>GDC Storage Check — Multi-Account Google Drive Quota CLI</title>
<style>
  :root { color-scheme: light dark; --bg: #ffffff; --fg: #111827; --muted: #4b5563; --card: #f9fafb; --border: #e5e7eb; --accent: #2563eb; }
  @media (prefers-color-scheme: dark) {
    :root { --bg: #0b1020; --fg: #f3f4f6; --muted: #9ca3af; --card: #111827; --border: #1f2937; --accent: #60a5fa; }
  }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: var(--bg); color: var(--fg); line-height: 1.65; }
  main { max-width: 720px; margin: 48px auto; padding: 0 20px; }
  .badge { display: inline-block; font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; border: 1px solid var(--border); background: var(--card); color: var(--muted); }
  h1 { font-size: 30px; line-height: 1.2; margin: 14px 0 10px; }
  h2 { font-size: 18px; margin-top: 28px; }
  p.lead { font-size: 17px; color: var(--muted); margin-top: 0; }
  .card { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 18px 20px; margin: 20px 0; }
  ul { padding-left: 20px; margin: 8px 0; }
  code, pre { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 13px; }
  code { background: var(--card); border: 1px solid var(--border); padding: 2px 6px; border-radius: 6px; }
  pre { background: var(--card); border: 1px solid var(--border); padding: 14px 16px; border-radius: 10px; overflow-x: auto; }
  a { color: var(--accent); text-decoration: none; }
  a:hover { text-decoration: underline; }
  footer { margin-top: 36px; padding-top: 16px; border-top: 1px solid var(--border); font-size: 14px; color: var(--muted); }
</style>
</head>
<body>
<main>
  <span class="badge">Open Source CLI · Stateless OAuth Broker</span>
  <h1>GDC Storage Check</h1>
  <p class="lead">Check Google Drive storage usage, free capacity, and plan tier status across multiple Google accounts in parallel from your terminal — sign in once per account.</p>

  <div class="card">
    <h2>Minimal Permission &amp; Zero-Storage Architecture</h2>
    <ul>
      <li><strong>Least-privilege OAuth scope:</strong> Requests only the non-sensitive <code>https://www.googleapis.com/auth/drive.file</code> scope solely to query <code>GET /drive/v3/about?fields=user,storageQuota</code>.</li>
      <li><strong>Zero access to personal files:</strong> The application cannot list, read, download, or modify any personal files in your Google Drive.</li>
      <li><strong>Stateless OAuth broker:</strong> Hosted at <code>gdc.3tsmart.com</code>, it performs PKCE (<code>S256</code>) token exchange and refresh without storing or logging tokens, authorization codes, or user metadata.</li>
      <li><strong>Local-only credentials:</strong> Refresh tokens remain strictly on your device in <code>~/.config/gdc/store.json</code> with owner-only permissions (<code>0600</code>).</li>
    </ul>
  </div>

  <h2>Quick Start</h2>
  <pre><code>gdc add personal --purpose "Personal" --plan "AI Pro"
gdc check --details</code></pre>

  <p>
    <a href="/faq">FAQ (EN / VI)</a> &middot;
    <a href="/privacy">Privacy Policy</a> &middot;
    <a href="https://github.com/thanhdotien278/Google-Drive-Storage-checking">Source Code on GitHub</a> &middot;
    <a href="/health">Broker Health</a>
  </p>

  <footer>
    Support: <a href="mailto:tienthanhapp278@gmail.com">tienthanhapp278@gmail.com</a>
  </footer>
</main>
</body>
</html>`;

const PRIVACY_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Privacy Policy — GDC Storage Check</title>
<style>
  :root { color-scheme: light dark; --bg: #ffffff; --fg: #111827; --muted: #4b5563; --card: #f9fafb; --border: #e5e7eb; --accent: #2563eb; }
  @media (prefers-color-scheme: dark) {
    :root { --bg: #0b1020; --fg: #f3f4f6; --muted: #9ca3af; --card: #111827; --border: #1f2937; --accent: #60a5fa; }
  }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: var(--bg); color: var(--fg); line-height: 1.65; }
  main { max-width: 720px; margin: 48px auto; padding: 0 20px; }
  h1 { font-size: 28px; margin-bottom: 6px; }
  h2 { font-size: 18px; margin-top: 26px; }
  .meta { color: var(--muted); font-size: 14px; margin-bottom: 24px; }
  code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 13px; background: var(--card); border: 1px solid var(--border); padding: 2px 6px; border-radius: 6px; }
  a { color: var(--accent); text-decoration: none; }
  a:hover { text-decoration: underline; }
</style>
</head>
<body>
<main>
  <h1>Privacy Policy — GDC Storage Check</h1>
  <p class="meta">Effective date: December 5, 2026 · Application domain: <code>https://gdc.3tsmart.com</code></p>

  <p><strong>GDC Storage Check</strong> is an open-source CLI tool paired with a stateless Cloudflare Worker OAuth broker at <code>https://gdc.3tsmart.com</code>.</p>

  <h2>1. Google User Data Accessed</h2>
  <p>GDC Storage Check requests only the non-sensitive scope <code>https://www.googleapis.com/auth/drive.file</code> solely to call the official Google Drive API v3 <code>drive.about.get</code> endpoint and read:</p>
  <ul>
    <li><code>user.emailAddress</code> and <code>user.displayName</code> (to identify the connected account in your local CLI table).</li>
    <li><code>storageQuota</code> (<code>limit</code>, <code>usage</code>, <code>usageInDrive</code>, <code>usageInDriveTrash</code>).</li>
  </ul>
  <p>The application never reads, lists, downloads, shares, or modifies any files in your Google Drive.</p>

  <h2>2. Google API Services User Data Policy (Limited Use)</h2>
  <p>GDC Storage Check's use and transfer of information received from Google APIs adheres to the <a href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>, including the Limited Use requirements.</p>

  <h2>3. Data Storage, Processing &amp; Zero-Retention Broker</h2>
  <ul>
    <li><strong>Local storage only:</strong> OAuth refresh tokens and account labels are stored locally on your machine in <code>~/.config/gdc/store.json</code> with strict owner-only permissions (<code>0700</code> directory, <code>0600</code> file).</li>
    <li><strong>Stateless broker:</strong> The OAuth broker at <code>gdc.3tsmart.com</code> only relays PKCE (<code>S256</code>) token exchange and refresh requests to <code>https://oauth2.googleapis.com/token</code>. It does not store, cache, or log authorization codes, PKCE verifiers, refresh tokens, access tokens, or user email addresses.</li>
  </ul>

  <h2>4. Data Sharing &amp; Revoking Access</h2>
  <p>No Google user data is sold, shared, or transferred to third parties or used for advertising. You can revoke access and delete local tokens at any time by running <code>gdc remove &lt;alias&gt;</code> or visiting <a href="https://myaccount.google.com/permissions">Google Account Permissions</a>.</p>

  <h2>5. Contact</h2>
  <p>Questions or privacy requests: <a href="mailto:tienthanhapp278@gmail.com">tienthanhapp278@gmail.com</a> · <a href="/">Home</a> · <a href="/faq">FAQ (EN / VI)</a></p>
</main>
</body>
</html>`;

const FAQ_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>FAQ — GDC Storage Check</title>
<style>
  :root { color-scheme: light dark; --bg: #ffffff; --fg: #111827; --muted: #4b5563; --card: #f9fafb; --border: #e5e7eb; --accent: #2563eb; }
  @media (prefers-color-scheme: dark) {
    :root { --bg: #0b1020; --fg: #f3f4f6; --muted: #9ca3af; --card: #111827; --border: #1f2937; --accent: #60a5fa; }
  }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: var(--bg); color: var(--fg); line-height: 1.65; }
  main { max-width: 720px; margin: 48px auto; padding: 0 20px; }
  h1 { font-size: 28px; margin-bottom: 6px; }
  h2 { font-size: 20px; margin-top: 28px; }
  h3 { font-size: 16px; margin-top: 18px; }
  .nav { color: var(--muted); font-size: 14px; margin-bottom: 24px; }
  .card { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 18px 20px; margin: 18px 0; }
  ul, ol { padding-left: 20px; margin: 8px 0; }
  code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 13px; background: var(--card); border: 1px solid var(--border); padding: 2px 6px; border-radius: 6px; }
  a { color: var(--accent); text-decoration: none; }
  a:hover { text-decoration: underline; }
</style>
</head>
<body>
<main>
  <h1>FAQ — GDC Storage Check</h1>
  <p class="nav">
    <a href="#en">English</a> &middot;
    <a href="#vi">Tiếng Việt</a> &middot;
    <a href="/">Home</a> &middot;
    <a href="/privacy">Privacy Policy</a>
  </p>

  <section id="en" class="card">
    <h2>English — Security &amp; Token FAQ</h2>
    <h3>What happens if <code>~/.config/gdc/store.json</code> is leaked?</h3>
    <p>The impact is much lower than leaking your Google password or browser cookies, but you should still revoke the exposed tokens immediately.</p>
    <ul>
      <li><strong>What an attacker CANNOT do (enforced by <code>drive.file</code> scope):</strong> Cannot sign in to your Google account, change your password or 2FA, read/list/download/modify/delete existing personal Drive files, or access Gmail, Google Photos, Calendar, Contacts, or billing.</li>
      <li><strong>What an attacker CAN do:</strong> Read the <code>email</code>, <code>alias</code>, <code>purpose</code>, <code>manualPlan</code>, and <code>expiresAt</code> metadata in the file, view Drive storage quota, upload spam files consuming Drive space (via <code>drive.file</code>), or reuse your personal BYO <code>clientId</code>/<code>clientSecret</code> if configured.</li>
    </ul>
    <p><strong>Immediate recovery steps:</strong></p>
    <ol>
      <li>Run <code>gdc remove &lt;alias&gt;</code> for each affected account, or open <a href="https://myaccount.google.com/permissions">Google Account Permissions</a> and remove access for <strong>GDC Storage Check</strong>.</li>
      <li>If using BYO mode, delete the exposed OAuth Client in Google Cloud Console and create a new one.</li>
      <li>Run <code>gdc add &lt;alias&gt;</code> again to issue fresh, clean tokens.</li>
    </ol>
  </section>

  <section id="vi" lang="vi" class="card">
    <h2>Tiếng Việt — Câu hỏi thường gặp</h2>
    <h3>Nếu bị lộ file <code>~/.config/gdc/store.json</code> thì sẽ bị sao?</h3>
    <p>Mức độ ảnh hưởng nhẹ hơn nhiều so với lộ mật khẩu hay cookie đăng nhập, nhưng bạn vẫn cần thu hồi token ngay lập tức.</p>
    <ul>
      <li><strong>Kẻ xấu KHÔNG làm được gì (nhờ scope tối thiểu <code>drive.file</code>):</strong> Không đăng nhập hay đổi được mật khẩu/2FA; không đọc, liệt kê, tải về, sửa hay xóa file cá nhân có sẵn trên Google Drive; không truy cập được Gmail, Google Photos, Calendar, Contacts hay thanh toán.</li>
      <li><strong>Kẻ xấu LÀM ĐƯỢC gì:</strong> Đọc danh sách <code>email</code>, <code>alias</code>, ghi chú <code>purpose</code>, <code>manualPlan</code>, <code>expiresAt</code> trong file; xem dung lượng Drive; upload file rác làm đầy bộ nhớ Drive (do scope <code>drive.file</code> cho phép tạo file mới); hoặc dùng ké quota API nếu bạn dùng chế độ BYO (<code>clientId</code>/<code>clientSecret</code>).</li>
    </ul>
    <p><strong>Cách xử lý ngay lập tức:</strong></p>
    <ol>
      <li>Chạy <code>gdc remove &lt;alias&gt;</code> cho từng tài khoản, hoặc vào <a href="https://myaccount.google.com/permissions">Google Account Permissions</a> và thu hồi quyền của <strong>GDC Storage Check</strong>.</li>
      <li>Nếu dùng chế độ BYO, xóa OAuth Client cũ trong Google Cloud Console và tạo cặp mới.</li>
      <li>Chạy lại <code>gdc add &lt;alias&gt;</code> để cấp bộ token mới hoàn toàn sạch.</li>
    </ol>
  </section>
</main>
</body>
</html>`;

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
