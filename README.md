# GDC Storage Check (`gdc`)

[![CI](https://github.com/thanhdotien278/Google-Drive-Storage-checking/actions/workflows/ci.yml/badge.svg)](https://github.com/thanhdotien278/Google-Drive-Storage-checking/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/thanhdotien278/Google-Drive-Storage-checking)](https://github.com/thanhdotien278/Google-Drive-Storage-checking/releases)
[![Website](https://img.shields.io/badge/Website-gdc.3tsmart.com-0071e3)](https://gdc.3tsmart.com)

[Tiếng Việt](README.vi.md) · [Homepage](https://gdc.3tsmart.com) · [FAQ (EN/VI)](https://gdc.3tsmart.com/faq) · [Privacy Policy](https://gdc.3tsmart.com/privacy)

Check Google Drive storage usage, free space, and plan tier status (`Free`, `Google One`, `AI Plus`, `AI Pro`, `AI Ultra`, `Workspace/Unlimited`) across all your Google accounts in parallel — right from your terminal, signing in once per account and without creating your own Google Cloud Project.

```text
~ % gdc
Alias     Email                   Purpose   Plan / Status                  Used     Free      Total      Usage
────────  ──────────────────────  ────────  ─────────────────────────────  ───────  ────────  ─────────  ────────────────────────
personal  alex.dev@gmail.com      Personal  Google One / AI Pro (2 TB)     1.42 TB  594.8 GB   2.00 TB   [███████░░░] 71.0%
work      team.ops@gmail.com      Work      Google AI Plus (200 GB)        168.6 GB  31.4 GB   200 GB   [████████░░] 84.3% ⚠
archive   backup.vault@gmail.com  Backup    Free (15 GB) ⬇ was AI Pro      14.6 GB   410 MB    15 GB   [██████████] 97.3% ❗
studio    media@studio.org        Studio    Unlimited / Workspace          4.81 TB        -  Unlimited   Unlimited

Totals: 4/4 accounts | Used: 6.41 TB | Free: 626.6 GB+ | Capacity: 2.21 TB+Unlimited
```

*(The CLI command is named `gdc` to avoid colliding with the common zsh/Oh My Zsh alias `gds` = `git diff --staged`.)*

---

## Features

- **Parallel Multi-Account Checks:** Queries every configured Google account concurrently with `Promise.allSettled`. One revoked or offline account never blocks the rest of your report.
- **Zero-Config OAuth (Sign In Once):** Connects out of the box to the shared stateless broker at [`https://gdc.3tsmart.com`](https://gdc.3tsmart.com) using OAuth 2.0 Loopback (`127.0.0.1`) + PKCE (`S256`). No Google Cloud Project needed.
- **Plan Inference & Downgrade Alerts:** Automatically recognizes tiers from `15 GB` to `30 TB` and `Unlimited`, pairs with custom `--plan` tags, and flags `⬇ was ...` or `⬆ was ...` if live capacity changes.
- **Per-Service Breakdown & Thresholds:** Color-coded progress bars alert you at `80%` (⚠ warning) and `95%` (❗ critical). Pass `--details` (`-d`) to inspect **Drive**, **Gmail+Photos**, and **Trash** usage separately.
- **Sorting, Filtering & SI Units:** Sort accounts by `free`, `used`, `percent`, or `alias`, target one account via `-a/--account`, toggle decimal `1000` units with `--si`, or disable ANSI colors with `NO_COLOR`.
- **Script-Ready JSON & CSV Export:** Emit structured `--json` payloads (with raw bytes, percentages, and plan change flags) or RFC-compliant `--csv` rows for cron jobs, shell scripts, and spreadsheets.
- **Account Tagging & Offline List:** Annotate each account with `--purpose`, `--plan`, and renewal date `--expires`. Review saved metadata offline with `gdc list`, or unlink cleanly via `gdc remove`.
- **Portable Config, Self-Host & BYO:** Copy a single `~/.config/gdc/store.json` file (`0600`) when moving machines without re-authenticating, or switch to a self-hosted Worker (`gdc init --broker`) or BYO OAuth client (`gdc init --file`).

---

## Commands in Action

### 1. Per-service storage breakdown (`gdc check --details`)

```text
~ % gdc check --details
Alias     Email             Plan / Status                Used      Free     Total   Usage                 Drive     Gmail+Photos  Trash
────────  ────────────────  ───────────────────────────  ────────  ───────  ──────  ────────────────────  ────────  ────────────  ───────
personal  alex@gmail.com    Google One / AI Pro (2 TB)   1.42 TB   594.8 GB 2.00 TB [███████░░░] 71.0%   1.18 TB   229.4 GB      16.2 GB
work      ops@acme.io       Google AI Plus (200 GB)      168.6 GB  31.4 GB  200 GB  [████████░░] 84.3% ⚠ 94.2 GB   68.9 GB       5.5 GB
archive   vault@gmail.com   Free (15 GB) ⬇ was AI Pro    14.6 GB   410 MB   15 GB   [██████████] 97.3% ❗11.9 GB   2.4 GB        310 MB

Totals: 3/3 accounts | Used: 1.60 TB | Free: 626.6 GB | Capacity: 2.21 TB
```

### 2. Sort, filter, and SI units (`--sort`, `-a`, `--si`)

```text
~ % gdc check --sort free --si
Alias     Email                   Purpose   Plan / Status                 Used      Free      Total    Usage
────────  ──────────────────────  ────────  ────────────────────────────  ────────  ────────  ───────  ──────────────────────
personal  alex.dev@gmail.com      Personal  Google One / AI Pro (2 TB)    1.56 TB   638.7 GB  2.20 TB  [███████░░░] 71.0%
work      team.ops@gmail.com      Work      Google AI Plus (200 GB)       181.0 GB  33.7 GB   215 GB   [████████░░] 84.3% ⚠
archive   backup.vault@gmail.com  Backup    Free (15 GB) ⬇ was AI Pro     15.7 GB   430 MB    16 GB    [██████████] 97.3% ❗

~ % gdc check --account work -d
Alias  Email               Purpose  Plan / Status            Used      Free     Total   Usage                 Drive    Gmail+Photos  Trash
─────  ──────────────────  ───────  ───────────────────────  ────────  ───────  ──────  ────────────────────  ───────  ────────────  ──────
work   team.ops@gmail.com  Work     Google AI Plus (200 GB)  168.6 GB  31.4 GB  200 GB  [████████░░] 84.3% ⚠  94.2 GB  68.9 GB       5.5 GB
```

### 3. Script-ready JSON & CSV export (`--json`, `--csv`)

<details>
<summary>View <code>gdc check --json</code> and <code>gdc check --csv</code> outputs</summary>

```json
{
  "checkedAt": "2026-12-05T13:45:00.000Z",
  "accounts": [
    {
      "ok": true,
      "alias": "personal",
      "email": "alex.dev@gmail.com",
      "purpose": "Personal",
      "quota": {
        "limitBytes": 2199023255552,
        "usageBytes": 1561306713292,
        "freeBytes": 637716542260,
        "usagePercent": 71.0,
        "status": "ok"
      },
      "plan": {
        "inferredPlan": "Google One / AI Pro (2 TB)",
        "change": "unchanged"
      }
    }
  ]
}
```

```csv
alias,email,purpose,plan,status,used_bytes,free_bytes,limit_bytes,usage_percent,used_human,free_human,limit_human,drive_bytes,other_bytes,trash_bytes,error
personal,alex.dev@gmail.com,Personal,Google One / AI Pro (2 TB),ok,1561306713292,637716542260,2199023255552,71.00,1.42 TB,594.8 GB,2.00 TB,1297416683520,246316187648,17573842124,
```

</details>

### 4. Account lifecycle (`add`, `tag`, `list`, `remove`)

```text
~ % gdc add personal --purpose "Personal" --plan "AI Pro" --expires 2027-01-15
Đang mở trình duyệt để xác thực Google (scope: drive.file)...
Đã thêm tài khoản [personal] (alex.dev@gmail.com) — AI Pro (2.00 TB), đã dùng 1.42 TB / 2.00 TB.

~ % gdc tag work --plan "AI Pro" --purpose "Team Assets" --expires 2027-03-01
Đã cập nhật thông tin cho [work] (team.ops@gmail.com).

~ % gdc list
Alias     Email                   Purpose      Plan Tag  Expires
────────  ──────────────────────  ───────────  ────────  ──────────
personal  alex.dev@gmail.com      Personal     AI Pro    2027-01-15
work      team.ops@gmail.com      Team Assets  AI Pro    2027-03-01
archive   backup.vault@gmail.com  Backup       (auto)    -

~ % gdc remove archive
Đã xóa tài khoản [archive] (backup.vault@gmail.com).
```

---

## CLI Command Reference

| Command | Key Flags | What It Does |
| :--- | :--- | :--- |
| `gdc` / `gdc check` | `-a` `-d` `--sort` `--si` `--json` `--csv` | Checks all saved accounts in parallel, renders colored usage bars, warnings, and totals. |
| `gdc add [alias]` | `--purpose` `--plan` `--expires` | Runs 1-time browser OAuth (`127.0.0.1` + PKCE) and saves the refresh token locally. |
| `gdc tag <alias>` | `--plan` `--purpose` `--expires` `--clear-plan` | Updates plan label, purpose note, or renewal date, or restores automatic tier inference. |
| `gdc list` | — | Lists saved aliases, emails, purposes, plan tags, and expiration dates completely offline. |
| `gdc remove <alias>` | `--no-revoke` | Deletes an account from local storage and revokes its refresh token at Google by default. |
| `gdc init` | `-b/--broker` `-f/--file` `--client-id` `--client-secret` | Optional: point to a self-hosted Cloudflare Worker broker or load BYO Google Cloud credentials. |

---

## Minimal Permission & Zero-Storage Architecture

Designed to be verifiable and compliant with the [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy). Zero web scraping, zero browser cookie extraction, and zero server-side token storage.

1. **01 · CLI (`Loopback + PKCE`):** `gdc add` starts a temporary `127.0.0.1` listener and generates an `S256` code verifier.
2. **02 · Google (`Official Consent`):** You sign in on Google and approve only the non-sensitive `drive.file` scope.
3. **03 · Broker (`Stateless Relay`):** `gdc.3tsmart.com` exchanges or refreshes tokens in memory with zero database or token logs.
4. **04 · Local (`Quota Read-Only`):** Tokens stay in `~/.config/gdc/store.json` (`0600`) to call `GET /drive/v3/about?fields=user,storageQuota` directly.

- **Least-privilege scope:** Requests only `https://www.googleapis.com/auth/drive.file` solely to query `drive.about.get`. The CLI **cannot list, read, download, or modify any personal files** in your Google Drive.
- **Zero-retention broker:** Hosted on Cloudflare Workers at `gdc.3tsmart.com` ([status](https://gdc.3tsmart.com/health)). Relays PKCE (`S256`) exchanges to `oauth2.googleapis.com/token` without storing codes, tokens, or emails.
- **Owner-only local file:** Refresh tokens live strictly on your machine (`0700` directory, `0600` file). Run `gdc remove <alias>` anytime to revoke access at Google.

See [Privacy Policy](https://gdc.3tsmart.com/privacy) and the bilingual [Security FAQ (EN / VI)](https://gdc.3tsmart.com/faq).

---

## Quick Start

Requires **Node.js >= 20**.

```bash
git clone https://github.com/thanhdotien278/Google-Drive-Storage-checking.git
cd Google-Drive-Storage-checking
npm install && npm run build && npm link
```

After `npm link`, `gdc` is available globally in your terminal. By default, `gdc` uses the Shared OAuth Broker at `https://gdc.3tsmart.com`, so **no Google Cloud Project or `gdc init` setup is required**:

```bash
gdc add personal --purpose "Personal" --plan "AI Pro"
gdc check --details
```

---

## Moving to a New Machine (No Need to Re-Add)

All saved accounts, custom tags (`--plan`, `--purpose`, `--expires`), and `refreshToken` values live in a single file: `~/.config/gdc/store.json`. Google refresh tokens are not bound to a specific device, so you have two options:

### Option 1: Copy `store.json` (fastest when migrating many accounts)

1. Install `gdc` on the new machine (`git clone` → `npm install && npm run build && npm link`).
2. Transfer `~/.config/gdc/store.json` from the old machine to `~/.config/gdc/store.json` on the new machine using a private channel (AirDrop, `scp`, USB, or a password manager — **never commit it to Git**).
3. Restore strict owner-only permissions:
   ```bash
   mkdir -p ~/.config/gdc && chmod 700 ~/.config/gdc
   chmod 600 ~/.config/gdc/store.json
   ```
4. Run `gdc` to check all accounts immediately without re-authenticating.

> **Note when sharing one `store.json` across two machines:** By default, `gdc remove <alias>` revokes the refresh token on Google's side as well. To remove an account from one machine only, pass `--no-revoke` (`gdc remove <alias> --no-revoke`).

### Option 2: Sign in fresh on the new machine

If you prefer independent per-device refresh tokens, install `gdc` on the new machine and run `gdc add <alias>` directly.

---

## Environment Variables

| Variable | Default | Description |
| :--- | :--- | :--- |
| `GDC_CONFIG_DIR` | `~/.config/gdc` | Directory where `store.json` is saved (`0700` dir, `0600` file; also falls back to legacy `GDS_CONFIG_DIR` / `~/.config/gds`). |
| `GDC_BROKER_URL` | `https://gdc.3tsmart.com` | Overrides the OAuth Broker URL (Cloudflare Worker; also accepts `GDS_BROKER_URL`). |
| `NO_COLOR` | *(unset)* | Disables ANSI colors in terminal output when set. |

---

## Plan Detection Note

Google does not provide a public REST API returning the commercial marketing name of Google One or Google AI plans (`AI Plus`, `AI Pro`, `AI Ultra`). `gdc` combines:
1. **Automatic inference** from `storageQuota.limit`.
2. **Optional manual tags** (`--plan`) with automatic `expectedLimitBytes` downgrade/upgrade detection.

---

## Development & Community

- Run build & tests: `npm run build && npx vitest run --reporter=verbose`
- Contributing guide: [CONTRIBUTING.md](CONTRIBUTING.md)
- Security policy: [SECURITY.md](SECURITY.md)
- Roadmap: [ROADMAP.md](ROADMAP.md)
- Changelog: [CHANGELOG.md](CHANGELOG.md)

## License

[MIT](LICENSE)
