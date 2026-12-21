import { describe, expect, it, vi } from "vitest";
import {
  AuthError,
  authorizeInteractive,
  normalizeBrokerUrl,
  refreshAccessToken,
} from "../src/google/oauth.js";

describe("oauth security hardening", () => {
  it("rejects broker URLs with userinfo, query string, or fragment", () => {
    expect(() => normalizeBrokerUrl("https://user:pass@gdc.3tsmart.com")).toThrow();
    expect(() => normalizeBrokerUrl("https://gdc.3tsmart.com/?next=evil")).toThrow();
    expect(() => normalizeBrokerUrl("https://gdc.3tsmart.com/#frag")).toThrow();
    expect(normalizeBrokerUrl("https://gdc.3tsmart.com/")).toBe("https://gdc.3tsmart.com");
  });

  it("handles non-JSON upstream error responses as AuthError", async () => {
    const htmlErrorFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response("<html>502 Bad Gateway</html>", {
        status: 502,
        statusText: "Bad Gateway",
      })
    );
    await expect(
      refreshAccessToken(
        {
          refreshToken: "1//rt",
          oauth: { clientId: "cid", clientSecret: "csec" },
        },
        htmlErrorFetch
      )
    ).rejects.toThrow(AuthError);
  });

  it("ignores mismatched state callbacks without aborting and HTML-escapes error callbacks", async () => {
    let capturedAuthUrl = "";
    const promise = authorizeInteractive(
      { clientId: "cid", clientSecret: "csec" },
      {
        timeoutMs: 5_000,
        openBrowserFn: (url) => {
          capturedAuthUrl = url;
        },
      }
    );
    const rejection = expect(promise).rejects.toThrow(AuthError);

    await vi.waitFor(() => {
      expect(capturedAuthUrl).not.toBe("");
    });

    const authUrl = new URL(capturedAuthUrl);
    const redirectUri = authUrl.searchParams.get("redirect_uri")!;
    const state = authUrl.searchParams.get("state")!;

    const badStateRes = await fetch(
      `${redirectUri}?state=wrong-state&error=<script>alert(1)</script>`
    );
    expect(badStateRes.status).toBe(400);
    expect(badStateRes.headers.get("Content-Security-Policy")).toContain("default-src 'none'");

    const validStateErrorRes = await fetch(
      `${redirectUri}?state=${encodeURIComponent(state)}&error=${encodeURIComponent("<img src=x onerror=alert(1)>")}`
    );
    expect(validStateErrorRes.status).toBe(400);
    const body = await validStateErrorRes.text();
    expect(body).not.toContain("<img src=x");
    expect(body).toContain("&lt;img src=x onerror=alert(1)&gt;");

    await rejection;
  });
});
