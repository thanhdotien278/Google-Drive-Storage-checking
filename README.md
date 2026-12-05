# Google Drive Storage Checking CLI (`gdc`)

[![CI](https://github.com/thanhdotien278/Google-Drive-Storage-checking/actions/workflows/ci.yml/badge.svg)](https://github.com/thanhdotien278/Google-Drive-Storage-checking/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/thanhdotien278/Google-Drive-Storage-checking)](https://github.com/thanhdotien278/Google-Drive-Storage-checking/releases)

[Tiếng Việt](README.vi.md)

A lightweight terminal CLI to check used space, free space, and subscription tier status (`Free`, `Google One`, `AI Plus`, `AI Pro`, `AI Ultra`, `Workspace/Unlimited`) across multiple Google accounts in parallel — **without signing in to each account repeatedly** and **without creating your own Google Cloud Project**.

*(The CLI command is named `gdc` to avoid colliding with the common zsh/Oh My Zsh alias `gds` = `git diff --staged`.)*

---

## Features

- **Zero-Config out of the box:** Connects by default to the stateless Shared OAuth Broker at `https://gdc.3tsmart.com` — run `gdc add`, approve once in your browser, and check anytime without re-authenticating.
- **Parallel multi-account checks:** Queries all configured accounts concurrently via `Promise.allSettled`.
- **100% Google Policy compliant:**
  - Uses only the official Google Drive API v3 endpoint (`GET /drive/v3/about?fields=user,storageQuota`).
  - Authenticates via **OAuth 2.0 Desktop Loopback (`127.0.0.1`) + PKCE (S256)**.
  - Requests only the minimal **non-sensitive scope** `https://www.googleapis.com/auth/drive.file` — the CLI **cannot read, list, or access any personal files** in your Google Drive.
  - The broker relays token exchange/refresh without storing or logging tokens; zero web scraping, zero browser cookie extraction, zero password storage.
- **Tier inference & downgrade detection:**
  - Automatically infers plan tiers from `storageQuota.limit` (`15 GB`, `100 GB`, `200 GB`, `400 GB`, `2 TB`, `5 TB`, `10 TB`, `20 TB`, `30 TB`, `Unlimited`).
  - Supports custom labels (`--plan`, `--purpose`, `--expires`) and warns (`⬇ was ...`) if an account's live quota drops below its expected tier (e.g., an expired AI Pro plan falling back to 15 GB Free).
- **Flexible output:** Colorized terminal table with progress bars and `80%`/`95%` alerts, Drive / Gmail+Photos / Trash breakdown (`--details`), `--json`, and `--csv`.
- **Local-only credential storage:** Refresh tokens and settings are stored locally in `~/.config/gdc/store.json` with strict owner-only permissions (`0700` directory, `0600` file).

---

## Quick Start

Requires **Node.js >= 20**.

```bash
git clone https://github.com/thanhdotien278/Google-Drive-Storage-checking.git
cd Google-Drive-Storage-checking
npm install
npm run build
npm link
```

After `npm link`, `gdc` is available globally in your terminal.

*(Upgrading from an older build that linked `gds`? Run `npm unlink -g google-drive-storage-checking && npm link` to remove the old `gds` shim. Legacy accounts in `~/.config/gds/store.json` are still read automatically for backward compatibility and saved to `~/.config/gdc/store.json` on update.)*

---

## Usage (Zero-Config Default Broker)

By default, `gdc` uses the Shared OAuth Broker at `https://gdc.3tsmart.com`, so **no Google Cloud Project or `gdc init` setup is required**.

```bash
# 1. Authenticate each Google account once in your browser
gdc add personal --purpose "Personal" --plan "AI Pro"
gdc add work --purpose "Work" --plan "AI Plus"
gdc add backup --purpose "Backup"

# 2. Check all accounts at once
gdc
gdc check --details          # Include Drive / Gmail+Photos / Trash columns
gdc check --sort free        # Sort by free | used | percent | alias
gdc check --account personal # Check a single account
gdc check --json             # JSON output
gdc check --csv              # CSV output

# 3. Manage saved accounts
gdc list
gdc tag work --plan "AI Pro" --expires 2027-01-15
gdc remove backup            # Revokes refresh token and removes local entry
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

## Advanced: Custom Broker or BYO OAuth Credentials

Only needed if you want to self-host your own broker or manage your own Google Cloud Project quota.

### Option A: Self-Hosted Cloudflare Worker OAuth Broker

Follow [broker/README.md](broker/README.md) to deploy your Worker, then point the CLI to it:

```bash
gdc init --broker https://<your-worker>.workers.dev
# or set the GDC_BROKER_URL environment variable
```

### Option B: BYO OAuth Credentials (Personal Google Cloud Project)

Never commit credentials to Git:

1. Open [Google Cloud Console](https://console.cloud.google.com/) and create a new project (e.g., `gdc-storage-check`).
2. Go to **APIs & Services → Library**, search for **Google Drive API**, and click **Enable**.
3. Go to **APIs & Services → OAuth consent screen** (or **Google Auth Platform**):
   - Choose **External**, fill in app name and support email.
   - Under **Scopes**, add `https://www.googleapis.com/auth/drive.file` (non-sensitive).
4. **Prevent 7-day token expiration:**
   - Under **Audience / OAuth consent screen**, click **Publish App** to move from `Testing` to **`In Production`**.
   - Because `drive.file` is non-sensitive, Google does **not** require a CASA security audit.
5. Go to **Clients → Create Client**, choose **Desktop app**, download the JSON file (`client_secret_*.json`), and load it:

```bash
gdc init --file ~/Downloads/client_secret_xxx.json
# or run `gdc init` to enter Client ID / Secret interactively
```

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

## FAQ

### What happens if `~/.config/gdc/store.json` is leaked?

The impact is much lower than leaking your Google password or browser cookies, but you should still revoke the exposed tokens immediately. See the bilingual web FAQ at [gdc.3tsmart.com/faq#en](https://gdc.3tsmart.com/faq#en).

1. **What an attacker CANNOT do (enforced by the minimal `drive.file` scope):**
   - Cannot sign in to your Google account, change your password, or alter 2FA settings.
   - Cannot read, list, download, modify, or delete any existing personal files in your Google Drive.
   - Cannot access Gmail, Google Photos, Calendar, Contacts, or billing information.
2. **What an attacker CAN do with `store.json`:**
   - Read the `email`, `alias`, `purpose`, `manualPlan`, and `expiresAt` metadata stored in the file.
   - Query Drive storage quota for those connected accounts.
   - Upload spam files that consume Drive storage (since `drive.file` permits creating new files and modifying/deleting files created by the same app).
   - *(If using BYO mode)* Extract your personal Google Cloud `clientId` / `clientSecret` and consume your API quota.
3. **Immediate recovery steps:**
   - Run `gdc remove <alias>` for each affected account (revokes the refresh token with Google), **or** open [Google Account Permissions](https://myaccount.google.com/permissions) → select **GDC Storage Check** → remove access.
   - *(If using BYO mode)* Delete the exposed OAuth Client in Google Cloud Console and create a new one.
   - Run `gdc add <alias>` again to issue fresh, clean tokens.

---

## Development & Community

- Run build & tests: `npm run build && npx vitest run --reporter=verbose`
- Contributing guide: [CONTRIBUTING.md](CONTRIBUTING.md)
- Security policy: [SECURITY.md](SECURITY.md)
- Roadmap: [ROADMAP.md](ROADMAP.md)
- Changelog: [CHANGELOG.md](CHANGELOG.md)

## License

[MIT](LICENSE)
