import { describe, expect, it, vi } from "vitest";
import { DriveApiError, fetchDriveAbout } from "../src/google/drive.js";
import { AuthError, refreshAccessToken } from "../src/google/oauth.js";

describe("fetchDriveAbout", () => {
  it("parses user and storageQuota from Drive API v3 response", async () => {
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          user: { displayName: "Thanh", emailAddress: "me@gmail.com" },
          storageQuota: {
            limit: "16106127360",
            usage: "5368709120",
            usageInDrive: "3221225472",
            usageInDriveTrash: "0",
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const about = await fetchDriveAbout("access-123", mockFetch);
    expect(about.user.emailAddress).toBe("me@gmail.com");
    expect(about.storageQuota.limit).toBe("16106127360");
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it("throws DriveApiError on 401 and 403", async () => {
    const fetch401 = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({ error: { message: "Invalid Credentials" } }),
        { status: 401 }
      )
    );
    await expect(fetchDriveAbout("bad", fetch401)).rejects.toThrow(DriveApiError);

    const fetch403 = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({ error: { message: "Drive API has not been used" } }),
        { status: 403 }
      )
    );
    await expect(fetchDriveAbout("bad", fetch403)).rejects.toThrow(
      /Google Drive API/
    );
  });
});

describe("refreshAccessToken", () => {
  it("returns fresh access token on success", async () => {
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({ access_token: "new-token", expires_in: 3600 }),
        { status: 200 }
      )
    );

    const res = await refreshAccessToken(
      {
        refreshToken: "1//refresh",
        oauth: { clientId: "cid", clientSecret: "csec" },
      },
      mockFetch
    );
    expect(res).toEqual({ accessToken: "new-token", expiresIn: 3600 });
  });

  it("throws AuthError with INVALID_GRANT when token is revoked", async () => {
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: "invalid_grant",
          error_description: "Token has been expired or revoked.",
        }),
        { status: 400 }
      )
    );

    await expect(
      refreshAccessToken(
        {
          refreshToken: "1//revoked",
          oauth: { clientId: "cid", clientSecret: "csec" },
        },
        mockFetch
      )
    ).rejects.toMatchObject({
      name: "AuthError",
      code: "INVALID_GRANT",
    } satisfies Partial<AuthError>);
  });
});
