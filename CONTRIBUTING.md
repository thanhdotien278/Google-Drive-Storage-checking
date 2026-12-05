# Contributing to Google Drive Storage Checking (`gds`)

Thank you for considering contributing to `gds`! All contributions are expected to follow our [Code of Conduct](CODE_OF_CONDUCT.md) and keep the tool strictly compliant with the Google API Services User Data Policy.

## Prerequisites

- **Node.js** `>= 20`
- **npm** `>= 10`
- No external Google SDK dependencies — keep runtime dependencies minimal.

## Local Setup

```bash
git clone https://github.com/thanhdotien278/Google-Drive-Storage-checking.git
cd Google-Drive-Storage-checking
npm install
npm run build
npx vitest run --reporter=verbose
```

## Project Structure

- `src/domain/`: Pure quota math (`quota.ts`) and tier inference / downgrade detection (`plan-detector.ts`).
- `src/google/`: OAuth 2.0 Loopback + PKCE (`oauth.ts`) and Drive API v3 `about.get` client (`drive.ts`).
- `src/storage/`: Local `store.json` persistence with strict `0700`/`0600` permissions (`store.ts`).
- `src/ui/`: Terminal table, CSV, and JSON formatters (`table.ts`).
- `src/cli.ts`: `commander` CLI wiring.
- `tests/`: Vitest unit tests using isolated temporary directories and mocked `fetch`.

## Pull Request Process

1. Check [existing issues](https://github.com/thanhdotien278/Google-Drive-Storage-checking/issues) (look for `good first issue` or `help wanted`) or open a new issue / [Discussion](https://github.com/thanhdotien278/Google-Drive-Storage-checking/discussions) before major changes.
2. Create a feature branch from `main` (e.g., `feat/my-feature` or `fix/issue-12`).
3. Keep changes focused and add/update unit tests in `tests/`.
4. Verify locally before opening a PR:
   ```bash
   npm run build
   npx vitest run --reporter=verbose
   ```
5. Never commit real OAuth credentials, `client_secret*.json`, `.env`, or `store.json`.
6. Use clear, concise commit messages (Conventional Commits such as `feat:`, `fix:`, `docs:`, `chore:` are encouraged).
