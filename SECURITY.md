# Security Policy

## Supported Versions

| Version | Supported |
| :--- | :--- |
| `1.0.x` | Yes |
| `0.1.x` | No |

## Security Model

- `gdc` supports both a **Stateless OAuth Broker (Option A2)** (`broker/`) and **Bring Your Own (BYO) OAuth Credentials** without bundling any `client_secret` in source control.
- In Broker mode, `GOOGLE_CLIENT_SECRET` is stored only as an encrypted Cloudflare Wrangler secret (`npx wrangler secret put GOOGLE_CLIENT_SECRET`). The Worker holds zero user state, never persists or logs tokens/codes/verifiers, and restricts `redirectUri` strictly to `http://127.0.0.1:<port>/oauth2callback` with PKCE (`S256`).
- Only the minimal non-sensitive `https://www.googleapis.com/auth/drive.file` scope is requested to query `drive.about.get`.
- OAuth credentials and refresh tokens are stored locally in `~/.config/gdc/store.json` (or `$GDC_CONFIG_DIR/store.json`) with owner-only permissions (`0700` directory, `0600` file).

## Reporting a Vulnerability

**Please do not report security vulnerabilities through public GitHub issues.**

Instead, report vulnerabilities privately via GitHub Security Advisories:

- https://github.com/thanhdotien278/Google-Drive-Storage-checking/security/advisories/new

### Response SLA

- **Acknowledgement:** Within **48 hours** of report submission.
- **Triage & Remediation:** Target fix or status update within **7 days**, followed by a coordinated release and advisory once resolved.
