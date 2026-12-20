# Markdown Viewer: deploy runbook

**https://markdown-viewer.websites.tkmworks.co.in**: type, paste or drop a Markdown file and read it
rendered, in a **Light** or **Dark** theme. A static, client-side app: nothing is uploaded. It ships
as one more app on the `tkmworks-websites` platform: whatever lands in `sites/markdown-viewer/` in
the Prod bucket is live at that hostname, and listed on the portal within a minute.

Same path as Resumint: GitHub Actions → OIDC → CICD hub role (`gh-hub-sites`) → `GitHubSitePublisherRole`
in Prod, which can write only under `sites/*`. No new DNS record, certificate, distribution or pipeline.

```
markdown-viewer/                          # GitHub: TkMWorks/markdown-viewer
├── .github/workflows/deploy-site.yml     # [approve] → test → build → check-dist → publish
├── scripts/
│   ├── publish-site.sh                   # upload order, cache headers, prune
│   └── check-dist.mjs                    # gate on dist/: CSP meta, no inline script/style, no .map
├── site.json                             # the portal card
├── src/  render.ts theme.ts main.ts styles.css sample.md
├── public/  mode-init.js favicon.svg
├── tests/render.test.ts                  # sanitizer, ids, toc, highlighting
└── index.html vite.config.ts
```

## What it does

- Live split view, plus **Edit** only and **Preview** only. Stacked on phones.
- Wears the same **daily Odisha theme** as the portal (see below), with a "Today: …" label.
- **Theme** select: Light or Dark, on top of the daily theme. The first visit follows the OS setting;
  the choice is then remembered. `public/mode-init.js` applies it before first paint.
- GitHub-flavoured Markdown: tables, task lists, strikethrough, fenced code with highlighting
  (bash, yaml, json, python, js/ts, sql, html/xml, css, diff, ini/toml, dockerfile, markdown).
- "On this page" list for documents with three or more headings, word count and reading time,
  a Copy button on code blocks, print stylesheet (preview only).
- **Open file** or drop a `.md`/`.txt` anywhere on the page (up to 5 MB).
- The draft is kept in this browser's `localStorage` (never sent anywhere). **Clear** empties it.

### The shared Odisha theme stays private

The theme source lives only in CodeCommit (`tkmworks-landing-page`, copied to `tkmworks-websites`).
This public repository never contains it. The page loads it at runtime from the platform, which
serves portal files on every app host under `/_tkm/`:

```html
<link rel="stylesheet" href="/_tkm/css/styles.css">
<script src="/_tkm/js/theme-init.js"></script>      <!-- sets data-day-theme, exposes window.TKM_THEME -->
```

`src/styles.css` only maps this app's `--mdv-*` variables onto the shared tokens (`--bg`, `--surface`,
`--surface-2`, `--ink`, `--muted`, `--line`, `--primary`, `--accent`, `--code`). A theme or palette
change in CodeCommit reaches the app on the next page load, with no redeploy of this repository.
`npm run check:dist` fails if the theme's names, `data-day-theme` or `oklch(` ever appear in this repo
or the build, so a careless copy-paste can't reach the public org.

What this protects, and what it doesn't: the repository, its history and any unreleased editions stay
private. The stylesheet itself is public the moment any page loads it, as it is on tkmworks.co.in today.

**One change is needed in the private `styles.css` (landing page, then `sync-theme.sh` into
`tkmworks-websites`) before the Light/Dark select does anything.** Today the dark palette sits only in an
`@media (prefers-color-scheme: dark)` block, so a manual choice can't override it. The app sets
`data-mode="light"` or `data-mode="dark"` on `<html>`. In the dark block:

1. change the selector `:root` to `:root:not([data-mode="light"])`, and
2. add the same dark declarations once more under `:root[data-mode="dark"]`.

Nothing else changes: with no `data-mode` set, every existing page behaves as before. Landing page,
portal, TechBytes and the apps can adopt the same switch later.

**Copies hosted elsewhere.** The public repository contains no Odisha theme, so anyone who builds and
hosts it themselves gets the app's own default dark palette. `public/mode-init.js` checks, before first
paint, whether the shared stylesheet defined its tokens; if not it sets `data-fallback` on `<html>`.
Light mode is only available where the shared theme is.

**Local work:** `npm start` and `npm run local` proxy `/_tkm/*` to `https://websites.tkmworks.co.in`,
so you see the real theme without storing any of it here.

### Safety

Rendered HTML goes through DOMPurify first (no scripts, handlers, iframes, forms or inline styles;
`javascript:` links dropped). The CSP `<meta>` adds a second wall: `script-src 'self'`,
`style-src 'self'`, `connect-src 'none'`. Images may load from `https:` (and `data:`), so a document
that embeds a remote image makes the visitor's browser fetch it. Remove `https:` from `img-src` in
`vite.config.ts` if you'd rather block that.

## How a request is served

| Visitor asks for | Router | Bucket key |
|---|---|---|
| `markdown-viewer.websites.tkmworks.co.in/` | SPA route | `sites/markdown-viewer/index.html` |
| `…/assets/index-Dt9AEbQE.js` | app file | `sites/markdown-viewer/assets/index-….js` |
| `…/mode-init.js`, `…/favicon.svg` | app file | `sites/markdown-viewer/…` |

There are no client-side routes, so the "no dots in route segments" rule never applies. Build base is `/`.

## Before the first deploy

1. **The platform is live**: `curl -sI https://websites.tkmworks.co.in/ | head -n 1` → 200.
2. **Organization secrets and variables exist** and are visible to the new repository
   (repository access: all, or include `markdown-viewer`):

   | Kind | Name | Value |
   |---|---|---|
   | Secret | `CICD_ACCOUNT_ID`, `PROD_ACCOUNT_ID` | account IDs |
   | Variable | `TKM_SITES_PUBLISHER_ROLE_NAME` | role name after `role/` in the stack's `GitHubSitePublisherRoleArn` output |
   | Variable | `TKM_SITES_BUCKET` | `SiteBucketName` output |
   | Variable (optional) | `TKM_SITES_HUB_ROLE_NAME` | default `gh-hub-sites` |

   The workflow builds both role ARNs from the two secrets, so no account ID is stored in a variable.
3. **The hub trusts new repositories.** Repos created after 15 July 2026 present the immutable OIDC
   subject; `gh-hub-sites` must be deployed with `GitHubOrgId=295064898`.
4. **The shared theme is reachable on app hosts**, with its fonts:
   `curl -sI https://anything.websites.tkmworks.co.in/_tkm/css/styles.css | head -n 1` → 200, and the same for
   `/_tkm/js/theme-init.js`. If the router only exposes some files under `/_tkm/`, add these two to it.
5. **Nothing uses the name**: `aws s3 ls s3://$SITES_BUCKET/sites/markdown-viewer/` is empty.

## Deploy

```bash
# 1. Check locally (Node 20+)
npm ci
npm test            # 8 tests
npm run build       # tsc + vite
npm run check:dist  # must print: check-dist OK
npm run local       # http://localhost:4173, the production build with its CSP and the live shared theme

# 2. Create the repository (once). Unzip into a folder named markdown-viewer, then:
git init -b main
gh repo create TkMWorks/markdown-viewer --public --source . --remote origin
```

Settings → Environments → **websites** (it exists if Resumint uses it): required reviewers = you,
deployment branches = `main` only. Then:

```bash
git add . && git commit -m "Markdown Viewer" && git push -u origin main
```

Actions → "Deploy site". The job runs in the `websites` environment, so it waits for your
approval, builds (tests and `check:dist` included), assumes the hub role, chains to the publisher role
and runs `publish-site.sh`:

1. hashed assets (`assets/`): immutable, cached a year
2. other files except HTML: cached 5 minutes
3. HTML: `no-cache`, uploaded last
4. `site.json`
5. prune: files the new build no longer has are deleted (`site.json` is kept)

### Check

```bash
H=https://markdown-viewer.websites.tkmworks.co.in
curl -sI $H/ | head -n 1                                              # 200
curl -s  $H/ | grep -c 'Content-Security-Policy'                      # 1
curl -sI $H/ | grep -iE 'strict-transport|x-content-type|x-frame'     # platform headers
curl -s  https://websites.tkmworks.co.in/data/sites.json | grep -i markdown   # within a minute
```

In a browser: switch the Theme, reload (it must stick), drop a `.md` file, and confirm the Console
shows no CSP or network errors.

## Update, roll back

- **Update:** push to `main`, approve the run. HTML is `no-cache`: the new version shows on the next load.
- **Code:** `git revert` and push, or re-run an earlier successful run.
- **Files:** restore earlier object versions in the site bucket (versioned, 30 days).
- **Unlist:** `"visibility": "hidden"` in `site.json`, then deploy. **Offline:** `aws s3 rm s3://$SITES_BUCKET/sites/markdown-viewer/ --recursive` with the internal publisher role.

## Variables

| Variable | Level | Default | Meaning |
|---|---|---|---|
| `TKM_SITE_ID` | repository | repository name | subdomain / folder |
| `TKM_BUILD_COMMAND` | repository | `npm ci && npm test && npm run build && npm run check:dist` | build and gate |
| `TKM_DIST_DIR`, `TKM_SITE_JSON` | repository | `dist`, `site.json` | output folder, portal card |
| `TKM_NODE_VERSION` | repository | `22` | Node for the build |

## Known limits

- `scripts/publish-site.sh` and the workflow are the site kit's own files, as shipped in the Resumint
  repository; the only change is the default build command, which adds `npm test` and `npm run check:dist`.
- The layout was checked against a stand-in for the shared stylesheet that has only its documented
  token names, not the real file. On the first preview, look for global rules in the shared CSS that
  restyle `body`, headings, links or buttons here; fix them in `src/styles.css` (all scoped `.mdv-*`).
- If the shared theme fails to load (for instance, a copy hosted outside TkMWorks), the app uses its own
  default dark palette, hides the Light/Dark select and the "Today" label, and still works.
- Visitor counting (`visit.js`) isn't included; adding it needs `connect-src https://apps.tkmworks.co.in` in the CSP.
- Actions are pinned by major version, not commit SHA.
- No `LICENSE` file yet.
