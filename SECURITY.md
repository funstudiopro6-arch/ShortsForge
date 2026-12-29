# Security policy

## Supported versions

| Version | Supported |
|---------|-----------|
| 1.x     | ✅        |
| < 1.0   | ❌        |

## What ShortsForge is (and is not)

ShortsForge is a static page: HTML, CSS and JavaScript with no backend, no accounts, no network requests and no analytics. Projects are stored in the browser's `localStorage` under `shortsforge:*` keys. Nothing is uploaded anywhere.

That shapes the threat model:

- **No server-side attack surface.** The optional `npx shortsforge` server is a local convenience for previewing; it serves files from the package directory, rejects path traversal, refuses unsupported methods and does not execute anything.
- **Stored data stays local.** Clearing site data deletes the projects — export JSON backups if you care about them.
- **Imported JSON is untrusted input.** The importer validates structure and limits project counts, and all rendered fields pass through an HTML-escaping helper, but treat backups from other people as you would any document from a stranger. A malformed file is rejected with a visible error instead of being loaded.

## Reporting a vulnerability

Please **do not** open a public issue for a security problem.

- Preferred: use GitHub's [private vulnerability reporting](https://github.com/funstudiopro6-arch/ShortsForge/security/advisories/new) for this repository.
- Alternative: open an issue that says only that you have a security report and ask for a private channel — do not include reproduction details.

Include the affected version, browser and steps to reproduce. You can expect an acknowledgement within a few days and a fix or mitigation in the next patch release. Credit is given in the changelog unless you prefer otherwise.

## Hardening notes

- Service-worker updates use a bumped `CACHE_VERSION`; stale caches are cleaned on activation.
- The app sets no inline event handlers and uses no `eval`; user text is escaped before it reaches the DOM.
- No secrets, tokens or API keys belong in this repository. The app is designed to work without any.
