# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0] - 2026-12-05

### Added
- Stateless Cloudflare Worker OAuth Broker (`broker/`) hosted at `https://gdc.3tsmart.com` for zero-config sign-in (`gdc init --broker <url>` / `GDC_BROKER_URL`) alongside BYO mode with per-account `authSource`.
- Public landing page, Privacy Policy (`/privacy`), and bilingual Security FAQ (`/faq`) hosted on `https://gdc.3tsmart.com`.
- Multi-machine migration guide (`~/.config/gdc/store.json`) and bilingual `store.json` security FAQ in `README.md` and `README.vi.md`.

### Changed
- Renamed CLI command from `gds` to `gdc` to avoid colliding with the common zsh/Oh My Zsh `gds` (`git diff --staged`) alias.
- Migrated default local storage and environment variables to `~/.config/gdc/store.json`, `GDC_CONFIG_DIR`, and `GDC_BROKER_URL` with automatic backward-compatible fallback for legacy `~/.config/gds/store.json`, `GDS_*`, and `https://gds.3tsmart.com`.
- Updated dependencies and CI workflows (`commander` 15.1.0, `vitest` 5.1.2, `@types/node` 26.6.11, `actions/checkout@v7`, `actions/setup-node@v6`).

## [0.1.0] - 2026-12-05

### Added
- Multi-account Google Drive storage CLI (`gds`) built with TypeScript and Node.js (`>=20`).
- OAuth 2.0 Desktop Loopback (`127.0.0.1`) + PKCE (`S256`) flow requesting only the minimal non-sensitive `drive.file` scope.
- Official Google Drive API v3 `about.get` integration fetching `user` and `storageQuota` in parallel via `Promise.allSettled`.
- Tier inference (`Free`, `Google One`, `AI Plus`, `AI Pro`, `AI Ultra`, `Workspace/Unlimited`) and downgrade/upgrade detection against `expectedLimitBytes`.
- Commands: `gds init`, `gds add`, `gds check` (default), `gds tag`, `gds list`, and `gds remove` (with OAuth token revocation).
- Output formats: aligned terminal table with progress bars and `80%`/`95%` alerts, `--details` breakdown, `--sort`, `--json`, and `--csv`.
- Atomic local config storage at `~/.config/gds/store.json` (overridable via `GDS_CONFIG_DIR`) with `0700`/`0600` permissions.
- Unit test suite covering quota math, tier detection, local store permissions, Drive/OAuth `fetch` handling, and output formatters.
