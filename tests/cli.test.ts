import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { saveStore, type StoreData } from "../src/storage/store.js";

const REPO_ROOT = path.resolve(import.meta.dirname, "..");
const TSX_BIN = path.join(REPO_ROOT, "node_modules", ".bin", "tsx");
const CLI_ENTRY = path.join(REPO_ROOT, "src", "cli.ts");

function runCli(
  args: string[],
  env: Record<string, string | undefined>
): { status: number; stdout: string; stderr: string } {
  const res = spawnSync(TSX_BIN, [CLI_ENTRY, ...args], {
    cwd: REPO_ROOT,
    env: { ...process.env, ...env },
    encoding: "utf8",
  });
  return {
    status: res.status ?? 1,
    stdout: res.stdout ?? "",
    stderr: res.stderr ?? "",
  };
}

describe("CLI commands integration (tag, list, check, report, export, import)", () => {
  let tmpDir: string;
  let restoreDir: string;
  const originalGdcEnv = process.env.GDC_CONFIG_DIR;

  beforeEach(() => {
    tmpDir = mkdtempSync(path.join(os.tmpdir(), "gdc-cli-src-"));
    restoreDir = mkdtempSync(path.join(os.tmpdir(), "gdc-cli-dst-"));
    process.env.GDC_CONFIG_DIR = tmpDir;

    const seed: StoreData = {
      version: 1,
      brokerUrl: "https://gdc.3tsmart.com",
      accounts: [
        {
          alias: "alpha",
          email: "alpha@gmail.com",
          purpose: "Work",
          groups: ["work"],
          refreshToken: "1//alpha-token",
          addedAt: "2026-12-01T00:00:00.000Z",
          updatedAt: "2026-12-01T00:00:00.000Z",
        },
        {
          alias: "beta",
          email: "beta@gmail.com",
          purpose: "Backup",
          groups: ["backup"],
          refreshToken: "1//beta-token",
          addedAt: "2026-12-01T00:00:00.000Z",
          updatedAt: "2026-12-01T00:00:00.000Z",
        },
      ],
    };
    saveStore(seed);
  });

  afterEach(() => {
    if (originalGdcEnv === undefined) {
      delete process.env.GDC_CONFIG_DIR;
    } else {
      process.env.GDC_CONFIG_DIR = originalGdcEnv;
    }
    rmSync(tmpDir, { recursive: true, force: true });
    rmSync(restoreDir, { recursive: true, force: true });
  });

  it("updates groups via `gdc tag` without clobbering on --purpose and handles --clear-groups + --add-group", () => {
    const env = { GDC_CONFIG_DIR: tmpDir };

    let res = runCli(["tag", "alpha", "--purpose", "Primary"], env);
    expect(res.status).toBe(0);
    expect(runCli(["list", "-g", "work"], env).stdout).toContain("alpha");

    res = runCli(["tag", "alpha", "--add-group", "AI-Pro,work"], env);
    expect(res.status).toBe(0);
    expect(runCli(["list", "-g", "ai-pro"], env).stdout).toContain("alpha");

    res = runCli(["tag", "alpha", "--remove-group", "work"], env);
    expect(res.status).toBe(0);
    expect(runCli(["list", "-g", "work"], env).stdout).toContain(
      'Không có tài khoản nào thuộc nhóm "work"'
    );

    res = runCli(
      ["tag", "alpha", "--clear-groups", "--add-group", "team"],
      env
    );
    expect(res.status).toBe(0);
    const listTeam = runCli(["list", "-g", "team"], env);
    expect(listTeam.stdout).toContain("alpha");
    expect(listTeam.stdout).not.toContain("beta");
  });

  it("validates --group, --account, --sort flags in check and report", () => {
    const env = { GDC_CONFIG_DIR: tmpDir };

    const missingJson = runCli(["check", "-g", "missing", "--json"], env);
    expect(missingJson.status).toBe(0);
    expect(JSON.parse(missingJson.stdout).accounts).toEqual([]);

    const missingCsv = runCli(["check", "-g", "missing", "--csv"], env);
    expect(missingCsv.status).toBe(0);
    expect(missingCsv.stdout.trim()).toContain("alias,email,purpose");

    const conflict = runCli(["check", "-a", "alpha", "-g", "work"], env);
    expect(conflict.status).toBe(1);
    expect(conflict.stderr).toContain("Không dùng đồng thời");

    const emptyGroup = runCli(["list", "-g", " , "], env);
    expect(emptyGroup.status).toBe(1);
    expect(emptyGroup.stderr).toContain("không hợp lệ");

    const invalidSort = runCli(["check", "--sort", "bogus"], env);
    expect(invalidSort.status).toBe(1);

    const reportMissing = runCli(["report", "-g", "missing"], env);
    expect(reportMissing.status).toBe(1);
    expect(reportMissing.stderr).toContain('Không có tài khoản nào thuộc nhóm "missing"');
  });

  it("exports encrypted backup with 0600 permissions, supports -o -, rejects unsafe flag combos, and imports via GDC_PASSPHRASE", () => {
    const srcEnv = { GDC_CONFIG_DIR: tmpDir };
    const encFile = path.join(tmpDir, "work.enc.json");

    const noEncFlag = runCli(
      ["export", "--passphrase", "secret", "-o", encFile],
      srcEnv
    );
    expect(noEncFlag.status).toBe(1);
    expect(noEncFlag.stderr).toContain("--encrypted");

    const noPass = runCli(["export", "--encrypted", "-o", encFile], srcEnv);
    expect(noPass.status).toBe(1);
    expect(noPass.stderr).toContain("non-interactive");

    const expRes = runCli(
      ["export", "--encrypted", "-g", "work", "-o", encFile],
      { ...srcEnv, GDC_PASSPHRASE: "cli-pass-2026" }
    );
    expect(expRes.status).toBe(0);
    expect(statSync(encFile).mode & 0o777).toBe(0o600);
    expect(readFileSync(encFile, "utf8")).not.toContain("1//alpha-token");

    const stdoutRes = runCli(
      ["export", "--encrypted", "-o", "-"],
      { ...srcEnv, GDC_PASSPHRASE: "cli-pass-2026" }
    );
    expect(stdoutRes.status).toBe(0);
    const parsedStdout = JSON.parse(stdoutRes.stdout) as { encrypted: boolean };
    expect(parsedStdout.encrypted).toBe(true);

    const dstEnv = { GDC_CONFIG_DIR: restoreDir, GDC_PASSPHRASE: "cli-pass-2026" };
    const impRes = runCli(["import", encFile], dstEnv);
    expect(impRes.status).toBe(0);
    expect(impRes.stdout).toContain("đã giải mã");

    const listDst = runCli(["list"], dstEnv);
    expect(listDst.stdout).toContain("alpha@gmail.com");
    expect(listDst.stdout).not.toContain("beta@gmail.com");
  });

  it("supports --passphrase-file for export/import, rejects conflicting passphrase flags, and preserves existing auth config on merge", () => {
    const passFile = path.join(tmpDir, "pass.txt");
    writeFileSync(passFile, "strong-file-passphrase-2026\n", { mode: 0o600 });
    const encFile = path.join(tmpDir, "file-pass.enc.json");

    const conflict = runCli(
      ["export", "--encrypted", "--passphrase", "abc", "--passphrase-file", passFile],
      { GDC_CONFIG_DIR: tmpDir }
    );
    expect(conflict.status).toBe(1);
    expect(conflict.stderr).toContain("Không dùng đồng thời");

    const expRes = runCli(
      ["export", "--encrypted", "--passphrase-file", passFile, "-o", encFile],
      { GDC_CONFIG_DIR: tmpDir }
    );
    expect(expRes.status).toBe(0);

    const impRes = runCli(
      ["import", encFile, "--passphrase-file", passFile],
      { GDC_CONFIG_DIR: restoreDir }
    );
    expect(impRes.status).toBe(0);
    expect(impRes.stdout).toContain("đã giải mã");

    const customBrokerBackup = path.join(tmpDir, "custom-broker.json");
    writeFileSync(
      customBrokerBackup,
      JSON.stringify({
        brokerUrl: "https://custom-broker.example.com",
        accounts: [
          {
            alias: "custom",
            email: "custom@gmail.com",
            refreshToken: "1//custom",
          },
        ],
      })
    );
    const customImp = runCli(["import", customBrokerBackup], {
      GDC_CONFIG_DIR: restoreDir,
    });
    expect(customImp.status).toBe(0);
    expect(customImp.stderr).toContain("giữ nguyên cấu hình OAuth/Broker");
  });
});
