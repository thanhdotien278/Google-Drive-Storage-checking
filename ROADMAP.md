# Roadmap

This roadmap outlines the planned direction for `gdc` over the next 3–6 months. Priorities may evolve based on community feedback in [Discussions](https://github.com/thanhdotien278/Google-Drive-Storage-checking/discussions).

## Near Term (`v0.2.x` — 1–2 months)

- **OS Keychain Token Storage ([#1](https://github.com/thanhdotien278/Google-Drive-Storage-checking/issues/1)):** Optional macOS Keychain / cross-platform secret store backend for OAuth refresh tokens while keeping `0600` JSON file storage as the default fallback.
- **Monitoring & Watch Mode ([#2](https://github.com/thanhdotien278/Google-Drive-Storage-checking/issues/2)):** Add `--warn-threshold`, `--fail-on-warning` exit codes for CI/cron alerts, and `--watch` terminal auto-refresh.
- **Plan Expiration Warnings ([#3](https://github.com/thanhdotien278/Google-Drive-Storage-checking/issues/3)):** Highlight upcoming or expired `expiresAt` plan dates directly in `gdc check`.

## Mid Term (`v0.3.x` — 3–6 months)

- **Headless / Device-less Auth Fallback:** Support pasting the loopback redirect URL manually in SSH or remote container sessions where no local browser can launch.
- **Snapshot History & Growth Delta:** Optionally track local quota history across checks to show 7-day / 30-day storage growth per account.
- **Homebrew Tap & npm Publish:** Package `gdc` for one-command installation via `npm install -g` or Homebrew.

## Non-Goals

- Scraping `one.google.com` or extracting browser cookies (violates Google Terms of Service).
- Pooling multiple free Google accounts into one virtual drive.
- Requesting broad `drive` or `drive.readonly` scopes when `drive.file` suffices for quota checks.
