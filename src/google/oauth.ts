import { spawn } from "node:child_process";
import crypto from "node:crypto";
import http from "node:http";
import type { AddressInfo } from "node:net";
import type { OAuthConfig } from "../storage/store.js";

export const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
export const DEFAULT_BROKER_URL = "https://gdc.3tsmart.com";
const LEGACY_BROKER_URL = "https://gds.3tsmart.com";

const GOOGLE_AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const GOOGLE_REVOKE_ENDPOINT = "https://oauth2.googleapis.com/revoke";

export type FetchLike = typeof fetch;

export type AuthProvider =
  | { type: "byo"; oauth: OAuthConfig }
  | { type: "broker"; brokerUrl: string };

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export class AuthError extends Error {
  constructor(
    message: string,
    public readonly code: "INVALID_GRANT" | "OAUTH_ERROR" | "TIMEOUT"
  ) {
    super(message);
    this.name = "AuthError";
  }
}

export function createPkcePair(): {
  codeVerifier: string;
  codeChallenge: string;
} {
  const codeVerifier = crypto.randomBytes(32).toString("base64url");
  const codeChallenge = crypto
    .createHash("sha256")
    .update(codeVerifier)
    .digest("base64url");
  return { codeVerifier, codeChallenge };
}

export function buildAuthUrl(params: {
  clientId: string;
  redirectUri: string;
  state: string;
  codeChallenge: string;
}): string {
  const url = new URL(GOOGLE_AUTH_ENDPOINT);
  url.searchParams.set("client_id", params.clientId);
  url.searchParams.set("redirect_uri", params.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", DRIVE_SCOPE);
  url.searchParams.set("access_type", "offline");
  url.searchParams.set("prompt", "select_account consent");
  url.searchParams.set("state", params.state);
  url.searchParams.set("code_challenge", params.codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  return url.toString();
}

export function openBrowser(url: string): void {
  const platform = process.platform;
  const cmd =
    platform === "darwin"
      ? { bin: "open", args: [url] }
      : platform === "win32"
        ? { bin: "rundll32", args: ["url.dll,FileProtocolHandler", url] }
        : { bin: "xdg-open", args: [url] };

  try {
    const child = spawn(cmd.bin, cmd.args, {
      detached: true,
      stdio: "ignore",
    });
    child.on("error", () => {
    });
    child.unref();
  } catch {
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const CALLBACK_HTML_HEADERS: Record<string, string> = {
  "Content-Type": "text/html; charset=utf-8",
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
  "X-Content-Type-Options": "nosniff",
  "Cache-Control": "no-store",
};

function timingSafeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function renderHtml(title: string, message: string): string {
  const safeTitle = escapeHtml(title);
  const safeMessage = escapeHtml(message);
  return `<!doctype html>
<html lang="vi">
<head><meta charset="utf-8"><title>${safeTitle}</title>
<style>body{font-family:-apple-system,BlinkMacSystemFont,sans-serif;max-width:520px;margin:64px auto;padding:24px;line-height:1.5;color:#1f2937}h1{font-size:20px;margin-bottom:8px}</style>
</head>
<body><h1>${safeTitle}</h1><p>${safeMessage}</p></body>
</html>`;
}

export async function exchangeCodeForTokens(
  params: {
    code: string;
    codeVerifier: string;
    redirectUri: string;
    oauth: OAuthConfig;
  },
  fetchFn: FetchLike = fetch
): Promise<TokenResponse> {
  const body = new URLSearchParams({
    code: params.code,
    client_id: params.oauth.clientId,
    client_secret: params.oauth.clientSecret,
    redirect_uri: params.redirectUri,
    code_verifier: params.codeVerifier,
    grant_type: "authorization_code",
  });

  const res = await fetchFn(GOOGLE_TOKEN_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
    signal: AbortSignal.timeout(15_000),
  });

  const data = await parseJsonSafe<{
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    error?: string;
    error_description?: string;
  }>(res);

  if (!res.ok || !data?.access_token) {
    throw new AuthError(
      `Đổi authorization code thất bại: ${data?.error_description ?? data?.error ?? res.statusText}`,
      data?.error === "invalid_grant" ? "INVALID_GRANT" : "OAUTH_ERROR"
    );
  }

  if (!data.refresh_token) {
    throw new AuthError(
      "Google không trả về refresh_token. Hãy thu hồi quyền app cũ ở Google Account rồi chạy lại `gdc add`.",
      "OAUTH_ERROR"
    );
  }

  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresIn: data.expires_in ?? 3600,
  };
}

export async function refreshAccessToken(
  params: { refreshToken: string; oauth: OAuthConfig },
  fetchFn: FetchLike = fetch
): Promise<{ accessToken: string; expiresIn: number }> {
  const body = new URLSearchParams({
    client_id: params.oauth.clientId,
    client_secret: params.oauth.clientSecret,
    refresh_token: params.refreshToken,
    grant_type: "refresh_token",
  });

  const res = await fetchFn(GOOGLE_TOKEN_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
    signal: AbortSignal.timeout(15_000),
  });

  const data = await parseJsonSafe<{
    access_token?: string;
    expires_in?: number;
    error?: string;
    error_description?: string;
  }>(res);

  if (!res.ok || !data?.access_token) {
    const isInvalidGrant = data?.error === "invalid_grant";
    throw new AuthError(
      isInvalidGrant
        ? "Refresh token đã hết hạn hoặc bị thu hồi (invalid_grant). Hãy chạy lại `gdc add`."
        : `Làm mới token thất bại: ${data?.error_description ?? data?.error ?? res.statusText}`,
      isInvalidGrant ? "INVALID_GRANT" : "OAUTH_ERROR"
    );
  }

  return {
    accessToken: data.access_token,
    expiresIn: data.expires_in ?? 3600,
  };
}

export function normalizeBrokerUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(`Broker URL không hợp lệ: ${rawUrl}`);
  }

  const isLocalHttp =
    parsed.protocol === "http:" &&
    (parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost");
  if (parsed.protocol !== "https:" && !isLocalHttp) {
    throw new Error(
      "Broker URL phải dùng HTTPS (chỉ cho phép HTTP cho localhost/127.0.0.1 khi phát triển)."
    );
  }
  if (
    parsed.username !== "" ||
    parsed.password !== "" ||
    parsed.search !== "" ||
    parsed.hash !== ""
  ) {
    throw new Error(
      "Broker URL không được chứa thông tin đăng nhập, query string hoặc fragment."
    );
  }

  return parsed.toString().replace(/\/+$/, "");
}

export function resolveAccountBrokerUrl(brokerUrl: string): string {
  const normalized = normalizeBrokerUrl(brokerUrl);
  return normalized === LEGACY_BROKER_URL ? DEFAULT_BROKER_URL : normalized;
}

async function parseJsonSafe<T>(res: Response): Promise<T | undefined> {
  try {
    return (await res.json()) as T;
  } catch {
    return undefined;
  }
}

export async function fetchBrokerConfig(
  brokerUrl: string,
  fetchFn: FetchLike = fetch
): Promise<{ clientId: string; scope: string }> {
  const baseUrl = normalizeBrokerUrl(brokerUrl);
  const res = await fetchFn(`${baseUrl}/oauth/config`, {
    method: "GET",
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(15_000),
  });

  const data = await parseJsonSafe<{
    clientId?: string;
    scope?: string;
    error?: string;
    error_description?: string;
  }>(res);

  if (!res.ok || !data?.clientId) {
    throw new AuthError(
      `Không lấy được cấu hình từ OAuth Broker: ${data?.error_description ?? data?.error ?? res.statusText}`,
      "OAUTH_ERROR"
    );
  }

  return {
    clientId: data.clientId,
    scope: data.scope ?? DRIVE_SCOPE,
  };
}

export async function exchangeCodeViaBroker(
  params: {
    code: string;
    codeVerifier: string;
    redirectUri: string;
    brokerUrl: string;
  },
  fetchFn: FetchLike = fetch
): Promise<TokenResponse> {
  const baseUrl = normalizeBrokerUrl(params.brokerUrl);
  const res = await fetchFn(`${baseUrl}/oauth/exchange`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      code: params.code,
      codeVerifier: params.codeVerifier,
      redirectUri: params.redirectUri,
    }),
    signal: AbortSignal.timeout(15_000),
  });

  const data = await parseJsonSafe<{
    accessToken?: string;
    refreshToken?: string;
    expiresIn?: number;
    error?: string;
    error_description?: string;
  }>(res);

  if (!res.ok || !data?.accessToken || !data?.refreshToken) {
    const isInvalidGrant = data?.error === "invalid_grant";
    throw new AuthError(
      `Đổi authorization code qua Broker thất bại: ${data?.error_description ?? data?.error ?? res.statusText}`,
      isInvalidGrant ? "INVALID_GRANT" : "OAUTH_ERROR"
    );
  }

  return {
    accessToken: data.accessToken,
    refreshToken: data.refreshToken,
    expiresIn: data.expiresIn ?? 3600,
  };
}

export async function refreshAccessTokenViaBroker(
  params: { refreshToken: string; brokerUrl: string },
  fetchFn: FetchLike = fetch
): Promise<{ accessToken: string; expiresIn: number }> {
  const baseUrl = normalizeBrokerUrl(params.brokerUrl);
  const res = await fetchFn(`${baseUrl}/oauth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken: params.refreshToken }),
    signal: AbortSignal.timeout(15_000),
  });

  const data = await parseJsonSafe<{
    accessToken?: string;
    expiresIn?: number;
    error?: string;
    error_description?: string;
  }>(res);

  if (!res.ok || !data?.accessToken) {
    const isInvalidGrant = data?.error === "invalid_grant";
    throw new AuthError(
      isInvalidGrant
        ? "Refresh token đã hết hạn hoặc bị thu hồi (invalid_grant). Hãy chạy lại `gdc add`."
        : `Làm mới token qua Broker thất bại: ${data?.error_description ?? data?.error ?? res.statusText}`,
      isInvalidGrant ? "INVALID_GRANT" : "OAUTH_ERROR"
    );
  }

  return {
    accessToken: data.accessToken,
    expiresIn: data.expiresIn ?? 3600,
  };
}

export async function revokeToken(
  token: string,
  fetchFn: FetchLike = fetch
): Promise<boolean> {
  try {
    const body = new URLSearchParams({ token });
    const res = await fetchFn(GOOGLE_REVOKE_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
      signal: AbortSignal.timeout(10_000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function authorizeInteractive(
  auth: OAuthConfig | AuthProvider,
  options?: {
    timeoutMs?: number;
    onAuthUrl?: (url: string) => void;
    openBrowserFn?: (url: string) => void;
    fetchFn?: FetchLike;
  }
): Promise<TokenResponse> {
  const fetchFn = options?.fetchFn ?? fetch;
  const openBrowserImpl = options?.openBrowserFn ?? openBrowser;
  const provider: AuthProvider =
    "type" in auth ? auth : { type: "byo", oauth: auth };
  const clientId =
    provider.type === "broker"
      ? (await fetchBrokerConfig(provider.brokerUrl, fetchFn)).clientId
      : provider.oauth.clientId;

  const timeoutMs = options?.timeoutMs ?? 180_000;
  const state = crypto.randomBytes(16).toString("hex");
  const { codeVerifier, codeChallenge } = createPkcePair();

  const { code, redirectUri } = await new Promise<{
    code: string;
    redirectUri: string;
  }>((resolve, reject) => {
    let settled = false;
    let activeRedirectUri = "";

    const server = http.createServer((req, res) => {
      if (!req.url) {
        res.writeHead(400);
        res.end("Bad request");
        return;
      }

      const reqUrl = new URL(req.url, "http://127.0.0.1");
      if (reqUrl.pathname !== "/oauth2callback") {
        res.writeHead(404);
        res.end("Not found");
        return;
      }

      const error = reqUrl.searchParams.get("error");
      const returnedState = reqUrl.searchParams.get("state");
      const returnedCode = reqUrl.searchParams.get("code");

      if (!returnedState || !timingSafeEqualString(returnedState, state)) {
        res.writeHead(400, CALLBACK_HTML_HEADERS);
        res.end(
          renderHtml(
            "Xác thực không hợp lệ",
            "Tham số state không khớp. Vui lòng quay lại tab đăng nhập Google và thử lại."
          )
        );
        return;
      }

      if (error) {
        res.writeHead(400, CALLBACK_HTML_HEADERS);
        res.end(
          renderHtml(
            "Xác thực bị hủy",
            `Google trả về lỗi: ${error}. Bạn có thể đóng tab này.`
          )
        );
        cleanup();
        reject(new AuthError(`Google OAuth bị từ chối: ${error}`, "OAUTH_ERROR"));
        return;
      }

      if (!returnedCode) {
        res.writeHead(400, CALLBACK_HTML_HEADERS);
        res.end(
          renderHtml(
            "Xác thực không hợp lệ",
            "Thiếu tham số code từ Google. Vui lòng thử lại."
          )
        );
        cleanup();
        reject(
          new AuthError("Callback OAuth không hợp lệ (thiếu code).", "OAUTH_ERROR")
        );
        return;
      }

      res.writeHead(200, CALLBACK_HTML_HEADERS);
      res.end(
        renderHtml(
          "Đăng nhập thành công!",
          "Bạn có thể đóng tab trình duyệt này và quay lại terminal."
        )
      );
      cleanup();
      resolve({ code: returnedCode, redirectUri: activeRedirectUri });
    });

    const timer = setTimeout(() => {
      cleanup();
      reject(
        new AuthError("Quá thời gian chờ đăng nhập OAuth (timeout).", "TIMEOUT")
      );
    }, timeoutMs);

    function cleanup(): void {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      server.close();
    }

    server.on("error", (err) => {
      cleanup();
      reject(err);
    });

    server.listen(0, "127.0.0.1", () => {
      const address = server.address() as AddressInfo;
      activeRedirectUri = `http://127.0.0.1:${address.port}/oauth2callback`;
      const authUrl = buildAuthUrl({
        clientId,
        redirectUri: activeRedirectUri,
        state,
        codeChallenge,
      });

      options?.onAuthUrl?.(authUrl);
      openBrowserImpl(authUrl);
    });
  });

  if (provider.type === "broker") {
    return exchangeCodeViaBroker(
      {
        code,
        codeVerifier,
        redirectUri,
        brokerUrl: provider.brokerUrl,
      },
      fetchFn
    );
  }

  return exchangeCodeForTokens(
    {
      code,
      codeVerifier,
      redirectUri,
      oauth: provider.oauth,
    },
    fetchFn
  );
}
