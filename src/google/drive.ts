import type { RawStorageQuota } from "../domain/quota.js";
import type { FetchLike } from "./oauth.js";

const DRIVE_ABOUT_URL =
  "https://www.googleapis.com/drive/v3/about?fields=user(displayName,emailAddress),storageQuota(limit,usage,usageInDrive,usageInDriveTrash)";

export interface DriveUser {
  displayName?: string;
  emailAddress: string;
}

export interface DriveAboutResponse {
  user: DriveUser;
  storageQuota: RawStorageQuota;
}

export class DriveApiError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
    this.name = "DriveApiError";
  }
}

/**
 * Fetch user identity and storageQuota from official Google Drive API v3 `about.get`.
 */
export async function fetchDriveAbout(
  accessToken: string,
  fetchFn: FetchLike = fetch
): Promise<DriveAboutResponse> {
  const res = await fetchFn(DRIVE_ABOUT_URL, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(15_000),
  });

  if (!res.ok) {
    let apiMessage = res.statusText;
    try {
      const errBody = (await res.json()) as {
        error?: { message?: string };
      };
      if (errBody.error?.message) {
        apiMessage = errBody.error.message;
      }
    } catch {
      // Ignore non-JSON error body
    }

    if (res.status === 401) {
      throw new DriveApiError(
        `Access token không hợp lệ hoặc đã hết hạn (401): ${apiMessage}`,
        401
      );
    }

    if (res.status === 403) {
      throw new DriveApiError(
        `Bị từ chối truy cập Drive API (403). Hãy kiểm tra đã bật "Google Drive API" trong Google Cloud Project chưa: ${apiMessage}`,
        403
      );
    }

    throw new DriveApiError(
      `Drive API lỗi (${res.status}): ${apiMessage}`,
      res.status
    );
  }

  const data = (await res.json()) as {
    user?: { displayName?: string; emailAddress?: string };
    storageQuota?: RawStorageQuota;
  };

  if (!data.user?.emailAddress || !data.storageQuota) {
    throw new DriveApiError(
      "Drive API trả về thiếu dữ liệu user hoặc storageQuota.",
      502
    );
  }

  return {
    user: {
      displayName: data.user.displayName,
      emailAddress: data.user.emailAddress,
    },
    storageQuota: data.storageQuota,
  };
}
