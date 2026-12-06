import { describe, expect, it } from "vitest";
import {
  decryptBackup,
  encryptBackup,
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

  it("rejects wrong passphrase and tampered ciphertext", () => {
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

    const tampered = {
      ...envelope,
      ciphertext:
        envelope.ciphertext.slice(0, -2) +
        (envelope.ciphertext.endsWith("AA") ? "BB" : "AA"),
    };
    expect(() => decryptBackup(tampered, "my-secret")).toThrow(
      /Giải mã thất bại/
    );
  });

  it("filters exported accounts by group and merges cleanly on import", () => {
    const store = sampleStore();
    const workOnlyEncrypted = serializeBackup(store, {
      group: "work",
      encrypted: true,
      passphrase: "pass",
    });

    const destinationStore: StoreData = {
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

    const merged = parseAndMergeBackup(workOnlyEncrypted, destinationStore, {
      passphrase: "pass",
    });

    expect(merged.wasEncrypted).toBe(true);
    expect(merged.importedCount).toBe(1);
    expect(merged.addedCount).toBe(1);
    expect(merged.store.accounts).toHaveLength(2);
    expect(merged.store.accounts.map((a) => a.alias)).toEqual([
      "work-main",
      "work-main-2",
    ]);

    const replaced = parseAndMergeBackup(workOnlyEncrypted, destinationStore, {
      passphrase: "pass",
      replace: true,
    });
    expect(replaced.store.accounts).toHaveLength(1);
    expect(replaced.store.accounts[0].email).toBe("work@gmail.com");
  });
});
