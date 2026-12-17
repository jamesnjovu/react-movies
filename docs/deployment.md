# Deployment

The site is served by GitHub Pages at https://jamesnjovu.github.io/react-movies, from the `gh-pages` branch.

There are two separate deployments:

| Part | Where it runs | How it is deployed |
| --- | --- | --- |
| React app (static files in `build/`) | GitHub Pages | Automatically on every push to `main`, or by hand from your machine |
| TMDB proxy (`worker/`) | Cloudflare Workers | By hand with `npx wrangler deploy`. Merging to `main` does **not** deploy it. See [tmdb-proxy.md](tmdb-proxy.md#deploy). |

## Option A: GitHub Actions (recommended)

The workflow in [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml) builds the app on every push to `main` and publishes it to the `gh-pages` branch.

One-time setup:

1. **Settings, Pages, Build and deployment, Source:** choose **Deploy from a branch**, then pick `gh-pages` / `(root)`. If the `gh-pages` branch does not exist yet, run the workflow once first (it creates the branch), then pick it.
2. Add the `TMDB_PROXY_URL` repository variable (or secret). See [environment.md](environment.md#github-actions).
3. Push to `main`, or run the workflow by hand from the Actions tab (**Deploy to GitHub Pages, Run workflow**).

What the workflow does:

- **Triggers:** every push to `main`, plus manual runs (`workflow_dispatch`).
- **Permissions:** `contents: write`, so it can push to the `gh-pages` branch.
- **Concurrency:** group `pages` with `cancel-in-progress: true`. A newer run cancels an older one that is still running.
- **Steps**, on `ubuntu-latest`:
  1. `actions/checkout@v4`
  2. `actions/setup-node@v4` with Node 20 and the npm cache
  3. `npm ci`
  4. "Check TMDB proxy URL": fails the job if neither the `TMDB_PROXY_URL` variable nor the secret is set
  5. `npm run build` with `REACT_APP_TMDB_PROXY_URL` set from `vars.TMDB_PROXY_URL || secrets.TMDB_PROXY_URL`
  6. `JamesIves/github-pages-deploy-action@v4` publishes `build/` to the `gh-pages` branch
- GitHub Actions sets `CI=true`, so the build fails on any ESLint warning. Run `CI=true npm run build` locally before you push (see [development.md](development.md#lint-and-build)).

There is no separate pull request check workflow: `deploy.yml` is the only workflow, and it runs only on `main`.

## Option B: from your machine

```bash
REACT_APP_TMDB_PROXY_URL=https://tmdb-proxy.<your-subdomain>.workers.dev npm run deploy
```

This builds and pushes to the same `gh-pages` branch from your machine. `npm run deploy` runs the `predeploy` script (`npm run build`) first, then `gh-pages -d build`, which pushes `build/` to the `gh-pages` branch of your `origin` remote. You need push access to the repository.

Before you run it:

- **Remove `REACT_APP_API_KEY` from `.env.local`.** `npm run build` reads `.env.local`, so a key there would be compiled into the published bundle. The proxy URL from the command line wins over the files.
- **Match CI if you want the same checks.** A local build doesn't treat ESLint warnings as errors unless you set `CI=true`:

  ```bash
  CI=true REACT_APP_TMDB_PROXY_URL=https://tmdb-proxy.<your-subdomain>.workers.dev npm run deploy
  ```

- **It is temporary.** The next push to `main` runs the workflow, which publishes over a manual deploy.

## `homepage` in package.json

```json
"homepage": "https://jamesnjovu.github.io/react-movies"
```

Create React App uses the path of `homepage` (`/react-movies`) as `PUBLIC_URL`, so the built `index.html` loads its scripts and styles from `/react-movies/static/...`. That is where GitHub Pages serves a project site.

If you fork the repo, rename it or move it to a custom domain:

1. Update `homepage`, for example `https://<user>.github.io/<repo>`, or the bare domain for a custom domain served from the root.
2. Add the new site's origin to `ALLOWED_ORIGINS` in `worker/wrangler.toml` and redeploy the worker (see [tmdb-proxy.md](tmdb-proxy.md#allowed-origins)). The origin is scheme and host only, for example `https://<user>.github.io`.
3. Update the live link in the [README](../README.md).

A wrong `homepage` gives a blank page, with 404s for the JavaScript and CSS files in the browser console.

## Why HashRouter

GitHub Pages only serves files. It can't send unknown paths to `index.html`, so with normal browser routing, refreshing `https://jamesnjovu.github.io/react-movies/movie/123` would show GitHub's 404 page.

The app uses `HashRouter` (set up in [`src/index.js`](../src/index.js)), so routes live after the `#`: `/react-movies/#/movie/123`, `/react-movies/#/tv/1399`. The browser never sends the part after `#` to the server, so GitHub Pages always serves `index.html`, and the router reads the route from the hash. Deep links and page refreshes work with no `404.html` redirect trick. The trade-off is the `#/` in every URL.

## Release checklist

Before merging a pull request into `main`:

- [ ] Tests pass: `CI=true npm test -- --watchAll=false`
- [ ] The production build passes with warnings as errors: `CI=true npm run build`
- [ ] **If the change adds or changes TMDB endpoints** (new paths in `src/app/api/movie_agent.js`):
  - [ ] Matching patterns are in `ALLOWED_PATHS` in `worker/src/index.js`
  - [ ] Tested through the proxy with `npx wrangler dev`, not only with `REACT_APP_API_KEY`
  - [ ] **Worker redeployed before merging** (`cd worker && npx wrangler deploy`). Merging deploys the site straight away; without the redeploy, the new pages get `404 Not found` from the proxy. Deploying the worker first is safe, because the live site only uses a subset of the allowlist.
- [ ] If the change touches `ALLOWED_ORIGINS` or any other worker code: worker redeployed
- [ ] If the change alters the Internet Archive matching rules: `CACHE_KEY` version bumped in `src/app/api/archive.js` (see [architecture.md](architecture.md#watching-legally))

After merging:

- [ ] The **Deploy to GitHub Pages** run in the Actions tab succeeded
- [ ] The live site loads after a hard refresh: the home page, a movie page and a TV page (for example `#/tv/1399`)

To roll back, revert the commit on `main`. The workflow redeploys the previous version. The worker is not rolled back automatically; an allowlist that has grown is harmless to an older site.
