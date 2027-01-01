# Deployment

Everything here is free. The app is static files and needs no server, database or API key.

## Option A — GitHub Pages from a branch

1. Push to `main`.
2. **Settings → Pages → Build and deployment**.
3. Source: **Deploy from a branch**; branch `main`, folder `/ (root)`.
4. Save. The site appears at `https://<user>.github.io/ShortsForge/` in a minute or two.

Relative asset paths and `.nojekyll` are already in place, so project sites work without configuration.

## Option B — GitHub Pages with Actions (recommended)

The repository ships `.github/workflows/deploy-pages.yml`, which stages only the app files (`index.html`, CSS, JS, service worker, manifest, `404.html`, `assets/`, `skills/`, docs) and deploys them.

1. **Settings → Pages → Source: GitHub Actions**.
2. Push to `main` (or run the workflow manually).
3. The deployment summary prints the live URL.

`test.yml` runs the full suite on Node 20 and 22 for every push and pull request. `release.yml` runs on a `v*` tag, builds both zips and attaches them to a GitHub release.

## Option C — npm package

```bash
npx shortsforge                        # http://127.0.0.1:8080
npx shortsforge --host 0.0.0.0         # phone on the same Wi-Fi
npx shortsforge --root ./extracted-zip # serve a release archive
```

The CLI is a zero-dependency Node static server (GET/HEAD, ETag/304, traversal blocking, dotfiles hidden, MIME map, styled 404). Node 18.17+ is required for the CLI only — the app itself needs no Node.

## Option D — release archive or any static host

`npm run package` (or the release assets) produce:

- `shortsforge-<version>.zip` — unzip and open `index.html`, or upload the folder to Netlify, Cloudflare Pages, Vercel static, S3, or a Raspberry Pi.
- `shortsforge-skill-<version>.zip` — the agent skill package (`SKILL.md`, `skills/creator-suite.md`, entry points, license).

## Updating a deployed copy

1. Change the app shell, then bump `CACHE_VERSION` in `sw.js` (`shortsforge-vX.Y.Z`).
2. Bump `version` in `package.json` and add a `CHANGELOG.md` entry.
3. Push. The service worker fetches the new shell on the next visit and deletes old caches on activation.

Returning visitors may need one extra reload if their browser served the old HTML from cache; the ETag-based server and the SW update flow keep that to a single refresh.

## Protect the main branch

The repository ships the exact rules in [`tools/protect-main.sh`](../tools/protect-main.sh). Protection settings need **admin** rights, so the GitHub App used by CI cannot apply them — run it once with your own token:

```bash
GH_TOKEN=<your admin token> ./tools/protect-main.sh
```

Or do it in the UI: **Settings → Branches → Add branch protection rule**, pattern `main`, then enable:

- *Require a pull request before merging* (1 approval, dismiss stale approvals);
- *Require status checks to pass* → add **Tests** and tick *Require branches to be up to date*;
- *Require conversation resolution*;
- block *force pushes* and *deletions*.

Leave *Do not allow bypassing the above settings* unchecked only if you want maintainers to be able to hotfix; tick it for a strict setup. The CI workflow already publishes the `Tests` check on every pull request, so the rule has something to require.

## Custom domain

Add a `CNAME` file at the repository root containing the domain, then configure DNS (`A`/`AAAA` to GitHub Pages, or `CNAME` for a subdomain) and enable HTTPS in **Settings → Pages**. The app's relative paths adapt automatically; no code change is needed.

## Offline behaviour

The service worker caches the shell and static assets. It is skipped on `localhost`, `127.0.0.1` and the sandbox preview host so development reloads stay fresh. On GitHub Pages the PWA installs from Chrome's menu and works offline after the first visit.

## Troubleshooting

| Problem | Check |
|---|---|
| Blank page | Console for 404s; paths are relative, so the folder layout must be preserved |
| Assets missing after deploy | `.nojekyll` present; branch/folder settings correct |
| Old UI after deploy | Bump `CACHE_VERSION`, reload twice |
| Manifest icon warnings | Icons live in `assets/`; keep names `icon-192.png`, `icon-512.png` |
| Workflow fails on permissions | Pages source must be *GitHub Actions*; workflow needs `pages: write` and `id-token: write` |
