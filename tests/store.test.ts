import { chmodSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type AccountRecord,
  filterAccountsByGroup,
  findAccount,
  getStorePath,
  loadStore,
  normalizeGroups,
  parseGoogleClientSecretsFile,
  removeAccountFromStore,
  saveStore,
  upsertAccount,
} from "../src/storage/store.js";

describe("local store", () => {
  let tmpDir: string;
  const originalGdcEnv = process.env.GDC_CONFIG_DIR;
  const originalGdsEnv = process.env.GDS_CONFIG_DIR;

  beforeEach(() => {
    tmpDir = mkdtempSync(path.join(os.tmpdir(), "gdc-store-test-"));
    process.env.GDC_CONFIG_DIR = tmpDir;
    delete process.env.GDS_CONFIG_DIR;
  });

  afterEach(() => {
    if (originalGdcEnv === undefined) {
      delete process.env.GDC_CONFIG_DIR;
    } else {
      process.env.GDC_CONFIG_DIR = originalGdcEnv;
    }
    if (originalGdsEnv === undefined) {
      delete process.env.GDS_CONFIG_DIR;
    } else {
      process.env.GDS_CONFIG_DIR = originalGdsEnv;
    }
    rmSync(tmpDir, { recursive: true, force: true });
  });

  it("returns empty store when file does not exist", () => {
    expect(loadStore()).toEqual({ version: 1, accounts: [] });
  });

  it("saves and reloads store with 0600 file permissions", () => {
    const account: AccountRecord = {
      alias: "personal",
      email: "me@gmail.com",
      purpose: "Cá nhân",
      manualPlan: "AI Pro",
      expectedLimitBytes: 2 * 1024 ** 4,
      refreshToken: "1//secret-refresh-token",
      addedAt: "2026-12-05T00:00:00.000Z",
      updatedAt: "2026-12-05T00:00:00.000Z",
    };

    const next = upsertAccount(
      { version: 1, oauth: { clientId: "cid", clientSecret: "csec" }, accounts: [] },
      account
    );
    saveStore(next);

    const loaded = loadStore();
    expect(loaded.oauth).toEqual({ clientId: "cid", clientSecret: "csec" });
    expect(loaded.accounts).toHaveLength(1);
    expect(findAccount(loaded.accounts, "personal")?.email).toBe("me@gmail.com");

    const mode = statSync(getStorePath()).mode & 0o777;
    expect(mode).toBe(0o600);

    const removed = removeAccountFromStore(loaded, "me@gmail.com");
    expect(removed.removed?.alias).toBe("personal");
    expect(removed.store.accounts).toHaveLength(0);
  });

  it("parses installed and web Google client_secret JSON formats", () => {
    const installedPath = path.join(tmpDir, "client_secret_installed.json");
    writeFileSync(
      installedPath,
      JSON.stringify({
        installed: { client_id: "id-1", client_secret: "sec-1" },
      })
    );
    expect(parseGoogleClientSecretsFile(installedPath)).toEqual({
      clientId: "id-1",
      clientSecret: "sec-1",
    });

    const webPath = path.join(tmpDir, "client_secret_web.json");
    writeFileSync(
      webPath,
      JSON.stringify({
        web: { client_id: "id-2", client_secret: "sec-2" },
      })
    );
    expect(parseGoogleClientSecretsFile(webPath)).toEqual({
      clientId: "id-2",
      clientSecret: "sec-2",
    });
  });

  it("persists brokerUrl and per-account authSource while preserving legacy accounts", () => {
    const brokerAccount: AccountRecord = {
      alias: "team",
      email: "team@gmail.com",
      authSource: {
        type: "broker",
        brokerUrl: "https://gdc-oauth-broker.example.workers.dev",
      },
      refreshToken: "1//broker-refresh",
      addedAt: "2026-12-05T00:00:00.000Z",
      updatedAt: "2026-12-05T00:00:00.000Z",
    };

    const legacyAccount: AccountRecord = {
      alias: "legacy",
      email: "legacy@gmail.com",
      refreshToken: "1//legacy-refresh",
      addedAt: "2026-12-05T00:00:00.000Z",
      updatedAt: "2026-12-05T00:00:00.000Z",
    };

    saveStore({
      version: 1,
      brokerUrl: "https://gdc-oauth-broker.example.workers.dev",
      accounts: [brokerAccount, legacyAccount],
    });

    const loaded = loadStore();
    expect(loaded.brokerUrl).toBe(
      "https://gdc-oauth-broker.example.workers.dev"
    );
    expect(loaded.accounts[0].authSource).toEqual({
      type: "broker",
      brokerUrl: "https://gdc-oauth-broker.example.workers.dev",
    });
    expect(loaded.accounts[1].authSource).toBeUndefined();
  });

  it("normalizes and filters accounts by groups", () => {
    expect(normalizeGroups(" Work, ai-pro , work, ")).toEqual(["work", "ai-pro"]);

    const accounts: AccountRecord[] = [
      {
        alias: "a1",
        email: "a1@gmail.com",
        groups: ["work", "ai-pro"],
        refreshToken: "1//a1",
        addedAt: "2026-12-05T00:00:00.000Z",
        updatedAt: "2026-12-05T00:00:00.000Z",
      },
      {
        alias: "a2",
        email: "a2@gmail.com",
        groups: ["backup"],
        refreshToken: "1//a2",
        addedAt: "2026-12-05T00:00:00.000Z",
        updatedAt: "2026-12-05T00:00:00.000Z",
      },
      {
        alias: "a3",
        email: "a3@gmail.com",
        refreshToken: "1//a3",
        addedAt: "2026-12-05T00:00:00.000Z",
        updatedAt: "2026-12-05T00:00:00.000Z",
      },
    ];

    expect(filterAccountsByGroup(accounts, "WORK").map((a) => a.alias)).toEqual(["a1"]);
    expect(filterAccountsByGroup(accounts, "backup,personal").map((a) => a.alias)).toEqual(["a2"]);
    expect(filterAccountsByGroup(accounts, " , ")).toEqual([]);
    expect(filterAccountsByGroup(accounts, "missing")).toEqual([]);
    expect(filterAccountsByGroup(accounts)).toHaveLength(3);
  });

  it("warns on POSIX when store.json has overly permissive file mode", () => {
    if (process.platform === "win32") return;
    saveStore({ version: 1, accounts: [] });
    chmodSync(getStorePath(), 0o644);
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      loadStore();
      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("chmod 600"));
    } finally {
      warnSpy.mockRestore();
    }
  });
});
