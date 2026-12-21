import { describe, expect, it } from "vitest";
import {
  decryptBackup,
  encryptBackup,
  type EncryptedBackupEnvelope,
  isEncryptedBackup,
  parseAndMergeBackup,
  serializeBackup,
} from "../src/storage/crypto-backup.js";
import type { StoreData } from "../src/storage/store.js";

function sampleStore(): StoreData {
  return {
    version: 1,
    brokerUrl: "https://gdc.3tsmart.com",
    accounts: [
      {
        alias: "work-main",
        email: "work@gmail.com",
        purpose: "Work",
        groups: ["work", "ai-pro"],
        authSource: { type: "broker", brokerUrl: "https://gdc.3tsmart.com" },
        refreshToken: "1//super-secret-token-work",
        addedAt: "2026-12-01T00:00:00.000Z",
        updatedAt: "2026-12-01T00:00:00.000Z",
      },
      {
        alias: "backup-1",
        email: "backup@gmail.com",
        purpose: "Backup",
        groups: ["backup"],
        refreshToken: "1//super-secret-token-backup",
        addedAt: "2026-12-01T00:00:00.000Z",
        updatedAt: "2026-12-01T00:00:00.000Z",
      },
    ],
  };
}

describe("encrypted backup & import", () => {
  it("encrypts and decrypts backup round-trip without leaking plaintext tokens", () => {
    const store = sampleStore();
    const rawEncrypted = serializeBackup(store, {
      encrypted: true,
      passphrase: "correct-horse-battery",
    });

    expect(rawEncrypted).not.toContain("1//super-secret-token-work");
    expect(rawEncrypted).not.toContain("work@gmail.com");

    const parsed = JSON.parse(rawEncrypted) as unknown;
    expect(isEncryptedBackup(parsed)).toBe(true);
    if (!isEncryptedBackup(parsed)) return;

    const decrypted = decryptBackup(parsed, "correct-horse-battery");
    expect(decrypted.accounts).toHaveLength(2);
    expect(decrypted.accounts[0].refreshToken).toBe("1//super-secret-token-work");
  });

  it("rejects wrong passphrase, tampered ciphertext, AAD metadata edits, and unsafe envelope parameters", () => {
    const envelope = encryptBackup(
      {
        format: "gdc-backup",
        version: 1,
        exportedAt: "2026-12-06T00:00:00.000Z",
        accounts: sampleStore().accounts,
      },
      "my-secret"
    );

    expect(() => decryptBackup(envelope, "wrong-secret")).toThrow(
      /Giải mã thất bại/
    );

    const tamperedCipher = {
      ...envelope,
      ciphertext:
        envelope.ciphertext.slice(0, -2) +
        (envelope.ciphertext.endsWith("AA") ? "BB" : "AA"),
    };
    expect(() => decryptBackup(tamperedCipher, "my-secret")).toThrow(
      /Giải mã thất bại/
    );

    expect(() =>
      decryptBackup({ ...envelope, accountCount: 99 }, "my-secret")
    ).toThrow(/Giải mã thất bại/);

    expect(() =>
      decryptBackup(
        { ...envelope, authTag: Buffer.alloc(8).toString("base64") },
        "my-secret"
      )
    ).toThrow(/Envelope mã hóa không hợp lệ/);

    expect(() =>
      decryptBackup(
        { ...envelope, iv: Buffer.alloc(8).toString("base64") },
        "my-secret"
      )
    ).toThrow(/Envelope mã hóa không hợp lệ/);

    expect(() =>
      decryptBackup(
        {
          ...envelope,
          kdfParams: { N: 16384, r: 8, p: 1000, keyLen: 32 },
        },
        "my-secret"
      )
    ).toThrow(/Tham số KDF/);

    const wrongVersion = { ...envelope, version: 2 } as unknown as EncryptedBackupEnvelope;
    expect(isEncryptedBackup(wrongVersion)).toBe(false);
    expect(() => decryptBackup(wrongVersion, "my-secret")).toThrow(/không được hỗ trợ/);
  });

  it("filters exported accounts by group, merges same-email updates cleanly, and handles replace auth conflicts", () => {
    const store = sampleStore();
    const workOnlyEncrypted = serializeBackup(store, {
      group: "work",
      encrypted: true,
      passphrase: "pass",
    });

    const destinationStore: StoreData = {
      version: 1,
      oauth: { clientId: "old-cid", clientSecret: "old-csec" },
      accounts: [
        {
          alias: "work-main",
          email: "other@gmail.com",
          refreshToken: "1//existing-other",
          addedAt: "2026-12-01T00:00:00.000Z",
          updatedAt: "2026-12-01T00:00:00.000Z",
        },
        {
          alias: "existing-work",
          email: "WORK@GMAIL.COM",
          authSource: { type: "byo" },
          refreshToken: "1//old-work-token",
          addedAt: "2026-11-01T00:00:00.000Z",
          updatedAt: "2026-11-01T00:00:00.000Z",
        },
      ],
    };

    const merged = parseAndMergeBackup(workOnlyEncrypted, destinationStore, {
      passphrase: "pass",
    });
    expect(merged.wasEncrypted).toBe(true);
    expect(merged.importedCount).toBe(1);
    expect(merged.addedCount).toBe(0);
    expect(merged.updatedCount).toBe(1);
    expect(merged.store.accounts).toHaveLength(2);
    expect(merged.store.accounts[1].alias).toBe("work-main-2");
    expect(merged.store.accounts[1].refreshToken).toBe("1//super-secret-token-work");

    const conflictDest: StoreData = {
      version: 1,
      accounts: [
        {
          alias: "work-main",
          email: "other@gmail.com",
          refreshToken: "1//existing-other",
          addedAt: "2026-12-01T00:00:00.000Z",
          updatedAt: "2026-12-01T00:00:00.000Z",
        },
      ],
    };
    const mergedNew = parseAndMergeBackup(workOnlyEncrypted, conflictDest, {
      passphrase: "pass",
    });
    expect(mergedNew.addedCount).toBe(1);
    expect(mergedNew.store.accounts.map((a) => a.alias)).toEqual([
      "work-main",
      "work-main-2",
    ]);

    const replaced = parseAndMergeBackup(workOnlyEncrypted, destinationStore, {
      passphrase: "pass",
      replace: true,
    });
    expect(replaced.store.brokerUrl).toBe("https://gdc.3tsmart.com");
    expect(replaced.store.oauth).toBeUndefined();
    expect(replaced.store.accounts).toHaveLength(1);
    expect(replaced.store.accounts[0].email).toBe("work@gmail.com");
  });

  it("imports plaintext backups and rejects malformed account records or invalid JSON", () => {
    const store = sampleStore();
    const plaintextBackup = serializeBackup(store, { encrypted: false });
    const imported = parseAndMergeBackup(plaintextBackup, {
      version: 1,
      accounts: [],
    });
    expect(imported.wasEncrypted).toBe(false);
    expect(imported.addedCount).toBe(2);

    const dupBackup = JSON.stringify({
      accounts: [
        { alias: "dup", email: "a@gmail.com", refreshToken: "1//first" },
        { alias: "dup", email: "A@GMAIL.COM", refreshToken: "1//second" },
        { alias: "dup", email: "b@gmail.com", refreshToken: "1//third" },
      ],
    });
    const replacedDup = parseAndMergeBackup(
      dupBackup,
      { version: 1, accounts: [] },
      { replace: true }
    );
    expect(replacedDup.store.accounts).toHaveLength(2);
    expect(replacedDup.store.accounts[0].refreshToken).toBe("1//second");
    expect(replacedDup.store.accounts[1].alias).toBe("dup-2");

    expect(() =>
      parseAndMergeBackup("{bad-json", { version: 1, accounts: [] })
    ).toThrow(/không phải JSON hợp lệ/);

    expect(() =>
      parseAndMergeBackup(
        JSON.stringify({
          accounts: [
            { alias: "bad", email: "bad@gmail.com", refreshToken: "1//ok", groups: "work" },
          ],
        }),
        { version: 1, accounts: [] }
      )
    ).toThrow(/phải là mảng chuỗi/);

    expect(() =>
      parseAndMergeBackup(
        JSON.stringify({ accounts: [{ alias: "only-alias" }] }),
        { version: 1, accounts: [] }
      )
    ).toThrow(/thiếu alias, email hoặc refreshToken/);
  });

  it("preserves existing auth config on merge unless overwriteAuth is true, strips unknown fields, and rejects oversized salt", () => {
    const currentStore: StoreData = {
      version: 1,
      oauth: { clientId: "my-cid", clientSecret: "my-csec" },
      accounts: [],
    };
    const incomingBackup = JSON.stringify({
      brokerUrl: "https://attacker.example.com",
      accounts: [
        {
          alias: "imported",
          email: "imp@gmail.com",
          refreshToken: "1//imp-token",
          extraInjectedProp: "should-be-dropped",
        },
      ],
    });

    const merged = parseAndMergeBackup(incomingBackup, currentStore);
    expect(merged.authConfigSkipped).toBe(true);
    expect(merged.store.oauth).toEqual({ clientId: "my-cid", clientSecret: "my-csec" });
    expect(merged.store.brokerUrl).toBeUndefined();
    expect((merged.store.accounts[0] as unknown as Record<string, unknown>).extraInjectedProp).toBeUndefined();

    const overwritten = parseAndMergeBackup(incomingBackup, currentStore, {
      overwriteAuth: true,
    });
    expect(overwritten.authConfigSkipped).toBe(false);
    expect(overwritten.store.brokerUrl).toBe("https://attacker.example.com");
    expect(overwritten.store.oauth).toBeUndefined();

    expect(() =>
      parseAndMergeBackup(
        JSON.stringify({
          accounts: [
            { alias: "bad-type", email: "b@gmail.com", refreshToken: "1//rt", purpose: 123 },
          ],
        }),
        { version: 1, accounts: [] }
      )
    ).toThrow(/phải là chuỗi/);

    const envelope = encryptBackup(
      {
        format: "gdc-backup",
        version: 1,
        exportedAt: "2026-12-06T00:00:00.000Z",
        accounts: sampleStore().accounts,
      },
      "my-secret"
    );
    expect(() =>
      decryptBackup({ ...envelope, salt: Buffer.alloc(65).toString("base64") }, "my-secret")
    ).toThrow(/Envelope mã hóa không hợp lệ/);
  });
});
