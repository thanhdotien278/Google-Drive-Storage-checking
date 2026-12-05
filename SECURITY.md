# Security Policy

## Supported Versions

| Version | Supported |
| :--- | :--- |
| `0.1.x` | Yes |

## Security Model

- `gds` follows a **Bring Your Own (BYO) OAuth Credentials** design and does not bundle any shared OAuth `client_secret` in source control.
- Only the minimal non-sensitive `https://www.googleapis.com/auth/drive.file` scope is requested to query `drive.about.get`.
- OAuth credentials and refresh tokens are stored locally in `~/.config/gds/store.json` (or `$GDS_CONFIG_DIR/store.json`) with owner-only permissions (`0700` directory, `0600` file).

## Reporting a Vulnerability

**Please do not report security vulnerabilities through public GitHub issues.**

Instead, report vulnerabilities privately via GitHub Security Advisories:

- https://github.com/thanhdotien278/Google-Drive-Storage-checking/security/advisories/new

### Response SLA

- **Acknowledgement:** Within **48 hours** of report submission.
- **Triage & Remediation:** Target fix or status update within **7 days**, followed by a coordinated release and advisory once resolved.
