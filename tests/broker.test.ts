import { describe, expect, it, vi } from "vitest";
import {
  type BrokerEnv,
  DRIVE_SCOPE,
  handleBrokerRequest,
} from "../broker/src/index.js";

const ENV: BrokerEnv = {
  GOOGLE_CLIENT_ID: "public-client-id.apps.googleusercontent.com",
  GOOGLE_CLIENT_SECRET: "super-secret-value",
};

describe("Cloudflare Worker OAuth Broker", () => {
  it("serves landing and privacy pages for Google OAuth Branding", async () => {
    const home = await handleBrokerRequest(
      new Request("https://gdc.3tsmart.com/"),
      ENV
    );
    expect(home.status).toBe(200);
    expect(home.headers.get("Content-Type")).toContain("text/html");
    const homeHtml = await home.text();
    expect(homeHtml).toContain("GDC Storage Check");
    expect(homeHtml).toContain("gdc.3tsmart.com");

    const privacy = await handleBrokerRequest(
      new Request("https://gdc.3tsmart.com/privacy"),
      ENV
    );
    expect(privacy.status).toBe(200);
    expect(privacy.headers.get("Content-Type")).toContain("text/html");
    const privacyHtml = await privacy.text();
    expect(privacyHtml).toContain("drive.file");
    expect(privacyHtml).toContain("gdc.3tsmart.com");

    const headHome = await handleBrokerRequest(
      new Request("https://gdc.3tsmart.com/", { method: "HEAD" }),
      ENV
    );
    expect(headHome.status).toBe(200);
    expect(headHome.headers.get("Content-Type")).toContain("text/html");
    expect(homeHtml).toContain("/faq");

    const faq = await handleBrokerRequest(
      new Request("https://gdc.3tsmart.com/faq"),
      ENV
    );
    expect(faq.status).toBe(200);
    expect(faq.headers.get("Content-Type")).toContain("text/html");
    const faqHtml = await faq.text();
    expect(faqHtml).toContain("What happens if");
    expect(faqHtml).toContain("myaccount.google.com/permissions");
    expect(faqHtml).toContain("Nếu bị lộ file");
    expect(faqHtml).toContain("gdc remove");

    const headFaq = await handleBrokerRequest(
      new Request("https://gdc.3tsmart.com/faq", { method: "HEAD" }),
      ENV
    );
    expect(headFaq.status).toBe(200);
    expect(headFaq.headers.get("Content-Type")).toContain("text/html");
  });

  it("renders redesigned landing page with terminal screenshots, full CLI features, and copy controls", async () => {
    const res = await handleBrokerRequest(
      new Request("https://gdc.3tsmart.com/"),
      ENV
    );
    expect(res.status).toBe(200);
    const html = await res.text();

    for (const token of [
      'role="tablist"',
      "gdc check --details",
      "gdc check --sort free --si",
      "gdc check --account personal --json",
      "gdc check --csv",
      "gdc add",
      "gdc tag",
      "gdc list",
      "gdc remove",
      "gdc init",
      "https://www.googleapis.com/auth/drive.file",
      'data-copy="copy-install"',
      "/privacy",
      "/faq",
      "/health",
      "https://github.com/thanhdotien278/Google-Drive-Storage-checking",
    ]) {
      expect(html).toContain(token);
    }
  });

  it("responds to GET /health", async () => {
    const res = await handleBrokerRequest(
      new Request("https://broker.example.workers.dev/health"),
      ENV
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  it("returns clientId and scope on GET /oauth/config without leaking client secret", async () => {
    const res = await handleBrokerRequest(
      new Request("https://broker.example.workers.dev/oauth/config"),
      ENV
    );
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).not.toContain(ENV.GOOGLE_CLIENT_SECRET);
    expect(JSON.parse(text)).toEqual({
      clientId: ENV.GOOGLE_CLIENT_ID,
      scope: DRIVE_SCOPE,
    });
  });

  it("returns 500 broker_misconfigured when env secrets are missing", async () => {
    const res = await handleBrokerRequest(
      new Request("https://broker.example.workers.dev/oauth/config"),
      { GOOGLE_CLIENT_ID: "", GOOGLE_CLIENT_SECRET: "" }
    );
    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({ error: "broker_misconfigured" });
  });

  it("rejects non-loopback redirectUri on POST /oauth/exchange", async () => {
    const verifier = "v".repeat(43);
    const badUris = [
      "https://evil.com/oauth2callback",
      "http://127.0.0.1:8080/wrong",
      "http://localhost:8080/oauth2callback",
    ];

    for (const redirectUri of badUris) {
      const res = await handleBrokerRequest(
        new Request("https://broker.example.workers.dev/oauth/exchange", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code: "auth-code",
            codeVerifier: verifier,
            redirectUri,
          }),
        }),
        ENV
      );
      expect(res.status).toBe(400);
      expect(await res.json()).toMatchObject({ error: "invalid_request" });
    }
  });

  it("exchanges valid loopback authorization code with client_secret", async () => {
    const verifier = "v".repeat(43);
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          access_token: "access-123",
          refresh_token: "1//refresh-123",
          expires_in: 3600,
        }),
        { status: 200 }
      )
    );

    const res = await handleBrokerRequest(
      new Request("https://broker.example.workers.dev/oauth/exchange", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: "auth-code",
          codeVerifier: verifier,
          redirectUri: "http://127.0.0.1:54321/oauth2callback",
        }),
      }),
      ENV,
      mockFetch
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      accessToken: "access-123",
      refreshToken: "1//refresh-123",
      expiresIn: 3600,
    });

    const [, init] = mockFetch.mock.calls[0];
    const params = new URLSearchParams(String(init?.body));
    expect(params.get("client_id")).toBe(ENV.GOOGLE_CLIENT_ID);
    expect(params.get("client_secret")).toBe(ENV.GOOGLE_CLIENT_SECRET);
    expect(params.get("redirect_uri")).toBe("http://127.0.0.1:54321/oauth2callback");
  });

  it("refreshes token and propagates invalid_grant errors", async () => {
    const okFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({ access_token: "fresh-token", expires_in: 3600 }),
        { status: 200 }
      )
    );

    const okRes = await handleBrokerRequest(
      new Request("https://broker.example.workers.dev/oauth/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: "1//refresh" }),
      }),
      ENV,
      okFetch
    );
    expect(okRes.status).toBe(200);
    expect(await okRes.json()).toEqual({
      accessToken: "fresh-token",
      expiresIn: 3600,
    });

    const errFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: "invalid_grant",
          error_description: "Token has been revoked.",
        }),
        { status: 400 }
      )
    );
    const errRes = await handleBrokerRequest(
      new Request("https://broker.example.workers.dev/oauth/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: "1//revoked" }),
      }),
      ENV,
      errFetch
    );
    expect(errRes.status).toBe(400);
    expect(await errRes.json()).toMatchObject({ error: "invalid_grant" });
  });

  it("enforces security headers, blocks cross-origin and non-JSON POSTs, enforces rate limits, and handles upstream failures", async () => {
    const landing = await handleBrokerRequest(
      new Request("https://gdc.3tsmart.com/"),
      ENV
    );
    expect(landing.headers.get("Strict-Transport-Security")).toContain("max-age=31536000");
    expect(landing.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(landing.headers.get("X-Frame-Options")).toBe("DENY");
    expect(landing.headers.get("Referrer-Policy")).toBe("no-referrer");
    expect(landing.headers.get("Content-Security-Policy")).toMatch(/script-src 'sha256-[^']+'/);

    const privacy = await handleBrokerRequest(
      new Request("https://gdc.3tsmart.com/privacy"),
      ENV
    );
    expect(privacy.headers.get("Content-Security-Policy")).toContain("script-src 'none'");

    const crossOrigin = await handleBrokerRequest(
      new Request("https://gdc.3tsmart.com/oauth/refresh", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "https://evil.example",
        },
        body: JSON.stringify({ refreshToken: "1//rt" }),
      }),
      ENV
    );
    expect(crossOrigin.status).toBe(403);
    expect(await crossOrigin.json()).toMatchObject({ error: "forbidden_origin" });

    const wrongCt = await handleBrokerRequest(
      new Request("https://gdc.3tsmart.com/oauth/refresh", {
        method: "POST",
        headers: { "Content-Type": "text/plain" },
        body: JSON.stringify({ refreshToken: "1//rt" }),
      }),
      ENV
    );
    expect(wrongCt.status).toBe(415);

    const badVerifier = await handleBrokerRequest(
      new Request("https://gdc.3tsmart.com/oauth/exchange", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: "auth-code",
          codeVerifier: "invalid space!".padEnd(43, "a"),
          redirectUri: "http://127.0.0.1:54321/oauth2callback",
        }),
      }),
      ENV
    );
    expect(badVerifier.status).toBe(400);

    const limitedEnv: BrokerEnv = {
      ...ENV,
      OAUTH_RATE_LIMITER: {
        limit: vi.fn().mockResolvedValue({ success: false }),
      },
    };
    const rateLimited = await handleBrokerRequest(
      new Request("https://gdc.3tsmart.com/oauth/refresh", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "cf-connecting-ip": "203.0.113.10",
        },
        body: JSON.stringify({ refreshToken: "1//rt" }),
      }),
      limitedEnv
    );
    expect(rateLimited.status).toBe(429);
    expect(rateLimited.headers.get("Retry-After")).toBe("60");

    const timeoutFetch = vi.fn<typeof fetch>().mockRejectedValue(
      Object.assign(new Error("timed out"), { name: "TimeoutError" })
    );
    const timeoutRes = await handleBrokerRequest(
      new Request("https://gdc.3tsmart.com/oauth/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: "1//rt" }),
      }),
      ENV,
      timeoutFetch
    );
    expect(timeoutRes.status).toBe(504);
    expect(await timeoutRes.json()).toMatchObject({ error: "upstream_timeout" });
  });
});
