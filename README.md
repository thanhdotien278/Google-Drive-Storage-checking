# Google Drive Storage Checking CLI (`gds`)

[![CI](https://github.com/thanhdotien278/Google-Drive-Storage-checking/actions/workflows/ci.yml/badge.svg)](https://github.com/thanhdotien278/Google-Drive-Storage-checking/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/thanhdotien278/Google-Drive-Storage-checking)](https://github.com/thanhdotien278/Google-Drive-Storage-checking/releases)

[Tiếng Việt](README.vi.md)

A lightweight terminal CLI to check used space, free space, and subscription tier status (`Free`, `Google One`, `AI Plus`, `AI Pro`, `AI Ultra`, `Workspace/Unlimited`) across multiple Google accounts in parallel — **without signing in to each account repeatedly**.

---

## Features

- **Parallel multi-account checks:** Queries all configured accounts concurrently via `Promise.allSettled`.
- **100% Google Policy compliant:**
  - Uses only the official Google Drive API v3 endpoint (`GET /drive/v3/about?fields=user,storageQuota`).
  - Authenticates via **OAuth 2.0 Desktop Loopback (`127.0.0.1`) + PKCE (S256)**.
  - Requests only the minimal **non-sensitive scope** `https://www.googleapis.com/auth/drive.file` — the CLI **cannot read, list, or access any personal files** in your Google Drive.
  - Zero web scraping, zero browser cookie extraction, zero password storage.
- **Tier inference & downgrade detection:**
  - Automatically infers plan tiers from `storageQuota.limit` (`15 GB`, `100 GB`, `200 GB`, `400 GB`, `2 TB`, `5 TB`, `10 TB`, `20 TB`, `30 TB`, `Unlimited`).
  - Supports custom labels (`--plan`, `--purpose`, `--expires`) and warns (`⬇ was ...`) if an account's live quota drops below its expected tier (e.g., an expired AI Pro plan falling back to 15 GB Free).
- **Flexible output:** Colorized terminal table with progress bars and `80%`/`95%` alerts, Drive / Gmail+Photos / Trash breakdown (`--details`), `--json`, and `--csv`.
- **Local-only credential storage:** Credentials and refresh tokens are stored in `~/.config/gds/store.json` with strict owner-only permissions (`0700` directory, `0600` file).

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

After `npm link`, `gds` is available globally in your terminal.

---

## Google Cloud OAuth Setup (One-Time)

`gds` follows the **Bring Your Own (BYO) OAuth Credentials** model. Each user creates a free Google Cloud Project and Desktop OAuth Client ID (never commit credentials to Git):

1. Open [Google Cloud Console](https://console.cloud.google.com/) and create a new project (e.g., `gds-storage-check`).
2. Go to **APIs & Services → Library**, search for **Google Drive API**, and click **Enable**.
3. Go to **APIs & Services → OAuth consent screen** (or **Google Auth Platform**):
   - Choose **External**, fill in app name and support email.
   - Under **Scopes**, add `https://www.googleapis.com/auth/drive.file` (non-sensitive).
4. **Prevent 7-day token expiration:**
   - Under **Audience / OAuth consent screen**, click **Publish App** to move from `Testing` to **`In Production`**.
   - Because `drive.file` is non-sensitive, Google does **not** require a CASA security audit. Refresh tokens remain long-lived in `In Production`, so you only sign in once per account.
   - *(On first sign-in, click **Advanced → Go to ... (unsafe)** on Google's unverified personal app prompt.)*
5. Go to **Clients → Create Client**, choose **Desktop app**, and download the JSON file (`client_secret_*.json`).

---

## Usage

```bash
# 1. Configure OAuth credentials once
gds init --file ~/Downloads/client_secret_xxx.json

# 2. Authenticate each Google account once
gds add personal --purpose "Personal" --plan "AI Pro"
gds add work --purpose "Work" --plan "AI Plus"
gds add backup --purpose "Backup"

# 3. Check all accounts at once
gds
gds check --details          # Include Drive / Gmail+Photos / Trash columns
gds check --sort free        # Sort by free | used | percent | alias
gds check --account personal # Check a single account
gds check --json             # JSON output
gds check --csv              # CSV output
gds check --warn-threshold 85 --fail-on-warning # Exit 1 at 85% usage or higher
gds check --watch 30         # Clear and refresh every 30 seconds (default: 60)

# 4. Manage saved accounts
gds list
gds tag work --plan "AI Pro" --expires 2027-01-15
gds remove backup            # Revokes refresh token and removes local entry
```

Without the new flags, `gds check` keeps its existing exit behavior: it exits
with status 1 only when every account check fails. `--fail-on-warning` also
returns 1 when any successfully checked account reaches `--warn-threshold`
(default: 80%). `--watch` repeatedly clears and redraws the table and exits
cleanly on `SIGINT` (Ctrl+C).

### Environment Variables

| Variable | Default | Description |
| :--- | :--- | :--- |
| `GDS_CONFIG_DIR` | `~/.config/gds` | Directory where `store.json` is saved (`0700` dir, `0600` file). |
| `NO_COLOR` | *(unset)* | Disables ANSI colors in terminal output when set. |

---

## Plan Detection Note

Google does not provide a public REST API returning the commercial marketing name of Google One or Google AI plans (`AI Plus`, `AI Pro`, `AI Ultra`). `gds` combines:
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
