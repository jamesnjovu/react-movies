# Environment variables

The React app is configured with `REACT_APP_*` environment variables. This page lists every variable, which file reads it, and how to set it locally and in GitHub Actions.

## Quick reference

| Situation | What to set | Where |
| --- | --- | --- |
| Local development (recommended) | `REACT_APP_TMDB_PROXY_URL` | `.env.local` |
| Local development without a worker | `REACT_APP_API_KEY` (v3 key) | `.env.local` |
| GitHub Pages build | `TMDB_PROXY_URL` | GitHub repository variable or secret |
| The worker itself | `TMDB_API_KEY` or `TMDB_READ_TOKEN`, plus `ALLOWED_ORIGINS` | Cloudflare secret, `worker/wrangler.toml` (see [tmdb-proxy.md](tmdb-proxy.md)) |

## App variables

Both are read in [`src/app/api/movie_agent.js`](../src/app/api/movie_agent.js). Set one of them, not both.

### `REACT_APP_TMDB_PROXY_URL`

- **What it is:** the base URL of your TMDB proxy worker, for example `https://tmdb-proxy.<your-subdomain>.workers.dev`.
- **What the code does:** trailing slashes are removed, then every TMDB request is sent to this URL with no credential attached. The worker adds the key on the server.
- **Precedence:** when it is set, it wins. `REACT_APP_API_KEY` is not sent with requests.
- **Is it secret?** No. Anyone can see it in the bundle, but without your key and outside your allowed origins it is useless to them.
- **Use it for:** every deployed build, and local development whenever you can.

### `REACT_APP_API_KEY`

- **What it is:** a TMDB **v3 API key** (TMDB, Settings, API, "API Key"). The v4 read access token does not work here, because the app sends the value as the `api_key` query parameter.
- **What the code does:** only used when `REACT_APP_TMDB_PROXY_URL` is empty. The app then calls `https://api.themoviedb.org/3` straight from the browser and adds `api_key=<your key>` to every request.
- **Use it for:** local development only. The key is visible to anyone who opens DevTools.
- **Never for a deployed build.** If this variable is set when you run `npm run build`, its value is compiled into the JavaScript, even when the proxy URL is also set (the code still references it).

### When neither is set

`isConfigured` in `movie_agent.js` is `false`. Requests go to TMDB with no key and fail. Wherever a page shows its error state, it shows:

> **TMDB is not configured**
> Set REACT_APP_TMDB_PROXY_URL (recommended) or REACT_APP_API_KEY in a .env file and restart the app. See the README for details.

On the home page this replaces the whole page, because the hero request fails. Rows that fail to load are hidden rather than showing an error.

## Variables set by the tooling

You normally don't set these yourself, but it helps to know them.

| Variable | Set by | Effect here |
| --- | --- | --- |
| `NODE_ENV` | Create React App | `development` for `npm start`, `production` for `npm run build`, `test` for `npm test`. You cannot override it. |
| `PUBLIC_URL` | Create React App, from `homepage` in `package.json` | Asset URLs start with `/react-movies`. See [deployment.md](deployment.md#homepage-in-packagejson). |
| `CI` | GitHub Actions sets `CI=true` on every runner | `npm run build` treats ESLint warnings as errors, and `npm test` runs once instead of watching. See [development.md](development.md#lint-and-build). |
| `PORT` | You, optionally | The dev server port (default 3000). Changing it breaks the worker's origin check unless you also add the new origin. See [below](#use-the-worker-locally). |

## Workflow variable

| Variable | Where | Read by |
| --- | --- | --- |
| `TMDB_PROXY_URL` | GitHub repository variable or secret | [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml), which passes it to the build as `REACT_APP_TMDB_PROXY_URL`. See [GitHub Actions](#github-actions). |

## Worker variables

The worker has its own settings. The React app never reads them.

| Variable | Kind | Where |
| --- | --- | --- |
| `TMDB_API_KEY` | Encrypted secret (v3 API key) | `npx wrangler secret put TMDB_API_KEY`, or `worker/.dev.vars` locally |
| `TMDB_READ_TOKEN` | Encrypted secret (v4 read access token, wins if both are set) | `npx wrangler secret put TMDB_READ_TOKEN`, or `worker/.dev.vars` locally |
| `ALLOWED_ORIGINS` | Plain variable | `[vars]` in `worker/wrangler.toml` |

All three are explained in [tmdb-proxy.md](tmdb-proxy.md).

## How Create React App loads env files

CRA reads these files from the project root. For each variable, the first file in the list that defines it wins.

| Command | Files read, highest priority first |
| --- | --- |
| `npm start` | `.env.development.local`, `.env.local`, `.env.development`, `.env` |
| `npm run build` (also `npm run deploy`) | `.env.production.local`, `.env.local`, `.env.production`, `.env` |
| `npm test` | `.env.test.local`, `.env.test`, `.env` (no `.env.local`) |

Things to know:

- **The shell wins.** A variable already set in your shell overrides every file, for example `REACT_APP_TMDB_PROXY_URL=... npm run build`.
- **Only `REACT_APP_*` reaches the code.** Other names (apart from `NODE_ENV`) are ignored by the app.
- **What is gitignored here** (see [`.gitignore`](../.gitignore)): `.env`, `.env.local`, `.env.development.local`, `.env.test.local` and `.env.production.local`. If you create `.env.development`, `.env.production` or `.env.test`, they would be committed, so never put a key in them.
- **`.env.example` is the committed template.** Copy it to `.env.local` and fill in one option.
- **Restart after a change.** Values are read when the dev server starts. Stop it with `Ctrl+C` and run `npm start` again after editing any env file.
- **Everything is baked into the public bundle.** At build time CRA replaces every `process.env.REACT_APP_*` with its literal value. GitHub Pages then serves those files to anyone, and anyone can read them in DevTools. Storing a value as a GitHub Secret doesn't help on its own, because the build still writes it into the bundle. That is why the TMDB key lives on the worker and not in the app.

## Use the worker locally

You need a deployed worker ([tmdb-proxy.md](tmdb-proxy.md#deploy)) or one running on your machine ([tmdb-proxy.md](tmdb-proxy.md#run-the-worker-locally)).

1. Create your local env file:

   ```bash
   cp .env.example .env.local
   ```

2. Edit `.env.local`, set the proxy URL and leave the key empty:

   ```bash
   REACT_APP_TMDB_PROXY_URL=https://tmdb-proxy.<your-subdomain>.workers.dev
   REACT_APP_API_KEY=
   ```

   For a worker running with `npx wrangler dev`, use `http://localhost:8787` instead.

3. Start the app (or restart it if it was running):

   ```bash
   npm start
   ```

4. Open http://localhost:3000. In DevTools, the Network tab should show requests going to your worker URL with no `api_key` parameter.

**Use port 3000.** The worker only answers browser requests whose `Origin` header exactly matches an entry in `ALLOWED_ORIGINS`, and `worker/wrangler.toml` lists `https://jamesnjovu.github.io,http://localhost:3000`. Any other origin gets a `403 Origin not allowed`. That response carries no CORS headers, so the browser console reports it as a CORS error. Watch out for:

- **Port 3000 already in use.** CRA offers to start on another port (3001 and so on). Answer no and free port 3000 instead.
- **`http://127.0.0.1:3000`.** That is a different origin from `http://localhost:3000`.
- **The "On Your Network" address** that `npm start` prints (for example, opening the app from your phone).

To allow another origin, add it to `ALLOWED_ORIGINS` in `worker/wrangler.toml` and redeploy the worker:

```bash
cd worker
npx wrangler deploy
```

See [Allowed origins](tmdb-proxy.md#allowed-origins) for the exact matching rules.

## Use a direct key locally

For a quick start without a worker. Local only.

1. Copy the template if you haven't yet:

   ```bash
   cp .env.example .env.local
   ```

2. Get your v3 API key from TMDB (Settings, API, "API Key") and put it in `.env.local`:

   ```bash
   REACT_APP_TMDB_PROXY_URL=
   REACT_APP_API_KEY=<your v3 API key>
   ```

3. Start or restart the app with `npm start`.

Caveats:

- The key is visible in the browser to anyone using your dev server.
- Requests go straight to TMDB, so the worker's allowlist is not involved. An endpoint that works here can still get a `404 Not found` through the proxy. Test new endpoints through the proxy before merging (see [Adding an endpoint](tmdb-proxy.md#adding-an-endpoint)).
- Before running `npm run deploy` from your machine, remove the key from `.env.local`. `npm run build` reads `.env.local` too, so the key would be compiled into the published bundle.

## GitHub Actions

The deploy workflow, [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml), never uses an API key. Deployed builds always go through the proxy.

What it does with the proxy URL:

1. It runs on every push to `main`, and when you start it by hand from the Actions tab (`workflow_dispatch`).
2. It reads `${{ vars.TMDB_PROXY_URL || secrets.TMDB_PROXY_URL }}`: the repository **variable** if it is set and not empty, otherwise the repository **secret**.
3. A step called "Check TMDB proxy URL" fails the job when that value is empty, with the error `TMDB_PROXY_URL is not set. Add it under Settings > Secrets and variables > Actions (Variables or Secrets).` A site without TMDB access is never published.
4. `npm run build` runs with `REACT_APP_TMDB_PROXY_URL` set to that value.
5. The `build/` folder is published to the `gh-pages` branch (see [deployment.md](deployment.md)).

To set it:

1. On GitHub, open the repository's **Settings, Secrets and variables, Actions**.
2. Either open the **Variables** tab and choose **New repository variable**, or open the **Secrets** tab and choose **New repository secret**. Both work.
3. Name it `TMDB_PROXY_URL` and paste the worker URL, for example `https://tmdb-proxy.<your-subdomain>.workers.dev`.
4. Rebuild: push to `main`, or open **Actions, Deploy to GitHub Pages, Run workflow**. Changing the value does nothing to the live site until the next build.

Variable or secret? The URL is not a secret, so a variable is simpler: you can read and edit it later. A secret is masked in the logs, but its value still ends up in the public bundle. If both exist, the variable is used.
