# TMDB proxy (Cloudflare Worker)

GitHub Pages only serves static files, and every `REACT_APP_*` variable ends up in the public JavaScript bundle (see [environment.md](environment.md#how-create-react-app-loads-env-files)). The only real way to keep the TMDB key secret is to keep it on a server. This repo includes a small proxy in [`worker/`](../worker/) that runs on **Cloudflare Workers** (the free tier is plenty):

```
Browser ──> tmdb-proxy.<you>.workers.dev ──(adds the secret key)──> api.themoviedb.org
```

Files:

- [`worker/src/index.js`](../worker/src/index.js): the worker code, including the endpoint allowlist (`ALLOWED_PATHS`).
- [`worker/wrangler.toml`](../worker/wrangler.toml): worker name (`tmdb-proxy`), entry point, compatibility date and `ALLOWED_ORIGINS`.

There is no `package.json` in `worker/`. Wrangler, Cloudflare's CLI, runs through `npx`, which downloads it on first use.

## What it protects and how

- **Credentials.** The TMDB key is stored as an encrypted Cloudflare secret. It is never in git, never in the bundle, and never part of a cache key.
- **Allowlist.** Only `GET` requests to the read-only TMDB endpoints in `ALLOWED_PATHS` are forwarded. Anything else gets `404 Not found`.
- **Origin check.** Browser requests from origins not listed in `ALLOWED_ORIGINS` get `403 Origin not allowed`, so other websites can't use your proxy from their visitors' browsers. Requests with **no** `Origin` header (curl, server scripts) pass this check, so it does not stop scripts. Rate limiting does (see [below](#optional-rate-limiting)).
- **Edge cache.** Successful responses are cached for 30 minutes, which keeps you well under TMDB's rate limits.

### Request flow

This is what `worker/src/index.js` does with each request, in order:

1. **Origin.** If the request has an `Origin` header that is not in `ALLOWED_ORIGINS` (and the list has no `*`), it returns `403 {"status_message":"Origin not allowed"}` with no CORS headers.
2. **Preflight.** `OPTIONS` returns `204` with CORS headers.
3. **Method.** Anything other than `GET` returns `405 {"status_message":"Method not allowed"}`. That includes `HEAD`, so `curl -I` gets a 405.
4. **Path.** Trailing slashes and a leading `/3` are removed, so `/3/movie/popular` and `/movie/popular/` both become `/movie/popular`. A path that matches no pattern in `ALLOWED_PATHS` returns `404 {"status_message":"Not found"}`.
5. **Credentials.** If neither `TMDB_API_KEY` nor `TMDB_READ_TOKEN` is set, it returns `500 {"status_message":"Proxy is missing TMDB credentials"}`.
6. **Query string.** Every query parameter is copied except `api_key` (callers can't supply their own key), and the parameters are sorted.
7. **Cache.** It looks the request up in the Cloudflare cache, keyed on the TMDB URL without credentials.
8. **TMDB.** On a cache miss it calls `https://api.themoviedb.org/3<path>`. With `TMDB_READ_TOKEN` it sends `Authorization: Bearer <token>` (the token wins if both secrets are set). Otherwise it adds `api_key=<TMDB_API_KEY>`.
9. **Response.** TMDB's status and body are passed through unchanged. A successful response gets `Cache-Control: public, max-age=1800` and is stored in the edge cache, so browsers also cache it for 30 minutes. An error response gets `Cache-Control: no-store` and is not cached.
10. **CORS.** When the request had an `Origin`, the response gets `Access-Control-Allow-Origin: <that origin>`, `Access-Control-Allow-Methods: GET, OPTIONS`, `Access-Control-Allow-Headers: Content-Type`, `Access-Control-Max-Age: 86400` and `Vary: Origin`.

Images are not proxied. The app loads them straight from `https://image.tmdb.org`, which needs no key. Internet Archive requests also go straight to `archive.org`.

Note on the edge cache: Cloudflare's Cache API documentation says Workers deployed to custom domains have working cache operations, and does not say the same for `*.workers.dev` addresses. If you rely on the cache to stay under TMDB's limits, consider serving the worker from a custom domain.

## Prerequisites

- A Cloudflare account (the free plan is enough). If you have never used Workers, open **Workers & Pages** in the Cloudflare dashboard once to choose your `workers.dev` subdomain.
- Node.js and npm, for `npx wrangler`.
- A TMDB account and a credential from **TMDB, Settings, API**: either the v3 **API Key** or the v4 **API Read Access Token**.

## Rotate the old key first

A TMDB key was committed to this repository's git history earlier, so treat it as public. Go to **TMDB, Settings, API**, regenerate the key, and use the new one below. See [Rotating the key](#rotating-the-key).

## Deploy

```bash
cd worker
npx wrangler login
npx wrangler secret put TMDB_API_KEY     # paste your new v3 API key
# (or: npx wrangler secret put TMDB_READ_TOKEN  for the v4 read access token)
npx wrangler deploy
```

- `npx wrangler login` opens your browser to authorize Wrangler with your Cloudflare account.
- `npx wrangler secret put ...` prompts for the value and stores it encrypted. If the worker does not exist yet, Wrangler offers to create it. You only need one of the two secrets.
- `npx wrangler deploy` uploads `src/index.js` with the `[vars]` from `wrangler.toml` and prints the worker URL, for example `https://tmdb-proxy.<your-subdomain>.workers.dev`. The `tmdb-proxy` part comes from `name` in `wrangler.toml`.

Then point the app at that URL: locally in `.env.local`, and for GitHub Pages as the `TMDB_PROXY_URL` repository variable or secret. See [environment.md](environment.md#use-the-worker-locally).

Redeploy with `npx wrangler deploy` (from `worker/`) whenever `worker/src/index.js` or `worker/wrangler.toml` changes. Secrets are kept across deploys.

## Allowed origins

`ALLOWED_ORIGINS` lives in `worker/wrangler.toml`:

```toml
[vars]
# Sites allowed to call the proxy from a browser (comma separated, no trailing slash).
ALLOWED_ORIGINS = "https://jamesnjovu.github.io,http://localhost:3000"
```

Edit it if your site lives somewhere other than `https://jamesnjovu.github.io`. How the code matches it:

- **Comma separated.** Spaces around each entry are trimmed and trailing slashes are stripped. Write entries without a trailing slash anyway.
- **Exact match** on scheme, host and port against the browser's `Origin` header.
- **An origin has no path.** The GitHub Pages site at `https://<user>.github.io/react-movies` has the origin `https://<user>.github.io`. An entry with `/react-movies` in it never matches.
- **Ports and hosts count.** `http://localhost:3000`, `http://localhost:3001` and `http://127.0.0.1:3000` are three different origins.
- **No patterns.** `https://*.github.io` is compared as a literal string, so it never matches.
- **`*` allows every origin.** It must be its own entry (for example `ALLOWED_ORIGINS = "*"`). The worker then echoes the caller's origin in `Access-Control-Allow-Origin` instead of sending a literal `*`. Don't use it for the live site: any website could then spend your TMDB quota from its visitors' browsers.
- **Empty or missing** means every browser request is rejected with 403. Requests without an `Origin` header still go through.

After editing, redeploy:

```bash
cd worker
npx wrangler deploy
```

Change the value in `wrangler.toml`, not in the Cloudflare dashboard: `wrangler deploy` sets the worker's variables from `wrangler.toml`, so a value edited in the dashboard is lost on the next deploy.

## Run the worker locally

Useful for testing a new endpoint before you deploy it.

1. Create `worker/.dev.vars` with one of the credentials (the file is gitignored):

   ```bash
   TMDB_API_KEY=<your v3 API key>
   # or
   # TMDB_READ_TOKEN=<your v4 read access token>
   ```

2. Start the worker:

   ```bash
   cd worker
   npx wrangler dev
   ```

   Wrangler prints the local address, `http://localhost:8787` by default. It uses the `[vars]` from `wrangler.toml`, so `http://localhost:3000` is already an allowed origin. Requests still go to the real TMDB API with your key.

3. Point the app at it in `.env.local`, then restart `npm start`:

   ```bash
   REACT_APP_TMDB_PROXY_URL=http://localhost:8787
   ```

Notes:

- Without `worker/.dev.vars`, every allowlisted request returns `500 Proxy is missing TMDB credentials`.
- Newer Wrangler versions also read a `.env` file in `worker/` for local secrets. Use either `.dev.vars` or `.env`, not both. Both are gitignored.
- Wrangler keeps local state in `worker/.wrangler/`, which is gitignored too.

## Test with curl

Use `curl -i` to see the status and headers. Don't use `curl -I`: it sends `HEAD`, which the worker rejects with 405.

```bash
PROXY=https://tmdb-proxy.<your-subdomain>.workers.dev   # or http://localhost:8787

# No Origin header, like a script: 200, no CORS headers
curl -i "$PROXY/movie/popular"

# Allowed origin: 200 with "Access-Control-Allow-Origin: http://localhost:3000"
curl -i -H "Origin: http://localhost:3000" "$PROXY/movie/popular"

# Unknown origin: 403 {"status_message":"Origin not allowed"}
curl -i -H "Origin: https://example.com" "$PROXY/movie/popular"

# Preflight from an allowed origin: 204
curl -i -X OPTIONS -H "Origin: http://localhost:3000" "$PROXY/movie/popular"

# Path not on the allowlist: 404 {"status_message":"Not found"}
curl -i "$PROXY/account"

# Not a GET: 405 {"status_message":"Method not allowed"}
curl -i -X POST "$PROXY/movie/popular"

# A TV endpoint, to confirm the deployed worker has the TV allowlist: 200
curl -i "$PROXY/tv/popular"
```

| Status | Meaning |
| --- | --- |
| 200 | Forwarded to TMDB (or served from the cache) |
| 204 | Preflight accepted |
| 401 | TMDB rejected the credential stored on the worker |
| 403 | `Origin` header not in `ALLOWED_ORIGINS` |
| 404 | Path not in `ALLOWED_PATHS` (or TMDB itself returned 404, for example an unknown id) |
| 405 | Method other than `GET` or `OPTIONS` |
| 500 | No `TMDB_API_KEY` or `TMDB_READ_TOKEN` on the worker |

## Allowlisted endpoints

These are the patterns in `ALLOWED_PATHS`, grouped by what uses them in the app. Every query parameter except `api_key` is passed through, so `append_to_response` works: details pages fetch their videos, credits and so on in the same request.

| Area | Allowlisted path | What the app calls it for |
| --- | --- | --- |
| Trending | `/trending/{movie,tv,all,person}/{day,week}` | `/trending/all/week`: home page hero (people filtered out). `/trending/movie/week`: Trending Movies (home, Movies hub). `/trending/tv/week`: Trending TV Series (home, TV Series hub). `person` and `day` are allowed but unused. |
| Movies | `/movie/{popular,now_playing,top_rated,upcoming}` | Rows on the home page and the Movies hub, and their "See all" pages |
| Movies | `/movie/{id}` | Movie details, with `append_to_response=videos,credits,recommendations,similar,release_dates,watch/providers` |
| Movies | `/movie/{id}/{videos,credits,recommendations,similar,images,release_dates,watch/providers,reviews}` | `/movie/{id}/videos`: the hero banner's trailer button. The others are not called directly. |
| TV | `/tv/{popular,airing_today,on_the_air,top_rated}` | Rows on the TV Series hub and their "See all" pages |
| TV | `/tv/{id}` | TV details, with `append_to_response=videos,aggregate_credits,recommendations,similar,content_ratings,watch/providers` |
| TV | `/tv/{id}/{videos,credits,aggregate_credits,recommendations,similar,images,content_ratings,watch/providers,reviews}` | `/tv/{id}/videos`: the hero banner's trailer button for a show. The others are not called directly. |
| TV | `/tv/{id}/season/{number}` | The season picker on TV details |
| Anime and Discover | `/discover/{movie,tv}` | The Discover page, all five Anime categories (`with_genres=16`, `with_original_language=ja`), and the Free to Stream row (`/discover/movie` with `watch_region` and `with_watch_monetization_types=free\|ads`) |
| Search | `/search/{movie,tv,person,multi}` | The search page (`/search/movie` and `/search/tv` in parallel, merged by popularity), and Free Classics, which matches Archive films to TMDB with `/search/movie` and `year`. `person` and `multi` are unused. |
| People | `/person/{id}` | Person page, with `append_to_response=combined_credits` |
| People | `/person/{id}/{movie_credits,tv_credits,combined_credits,images}` | Not called directly |
| Genres | `/genre/{movie,tv}/list` | Genre chips on the home page and hubs, and the Discover genre filter |
| Other | `/configuration` | Not called |

## Adding an endpoint

A new TMDB call needs changes in **two** places, plus a worker deploy:

1. Add the call in [`src/app/api/movie_agent.js`](../src/app/api/movie_agent.js) (see [architecture.md](architecture.md#add-a-tmdb-call)).
2. Add a pattern to `ALLOWED_PATHS` in [`worker/src/index.js`](../worker/src/index.js). Patterns are tested against the path without the `/3` prefix or a trailing slash. Anchor them with `^` and `$` and use `\d+` for ids, for example:

   ```js
   /^\/tv\/\d+\/season\/\d+\/episode\/\d+$/,
   ```

3. Test through the proxy with `npx wrangler dev` (see [Run the worker locally](#run-the-worker-locally)). Testing with `REACT_APP_API_KEY` skips the worker, so it can't catch a missing pattern.
4. Redeploy the worker before merging to `main`, because merging deploys the site straight away:

   ```bash
   cd worker
   npx wrangler deploy
   ```

   Adding patterns is safe for the live site, which only uses a subset.

Until the worker is redeployed, the proxy answers the new path with `404 Not found`. Pages then show "We couldn't find what you were looking for." and rows quietly disappear.

If a new call sends a custom request header, also add it to `Access-Control-Allow-Headers` in `corsHeaders` in the worker. Only `Content-Type` is allowed now, so the browser's preflight would fail.

## Rotating the key

1. In **TMDB, Settings, API**, regenerate the key (or token).
2. Store the new value. This overwrites the old secret. `wrangler secret put` creates a new version of the worker and deploys it immediately:

   ```bash
   cd worker
   npx wrangler secret put TMDB_API_KEY      # or TMDB_READ_TOKEN
   ```

3. If you switched from one kind to the other, delete the old secret. The read token wins when both are set, but there is no reason to keep a dead one:

   ```bash
   npx wrangler secret delete TMDB_API_KEY
   ```

4. Check which secrets exist (names only) and that requests work:

   ```bash
   npx wrangler secret list
   curl -i "https://tmdb-proxy.<your-subdomain>.workers.dev/movie/popular"
   ```

The app does not need a rebuild, because it never sees the key. Rotate whenever a key may have leaked: committed to git, or built into a bundle through `REACT_APP_API_KEY`.

## Optional: rate limiting

The origin check doesn't stop scripts, because they can leave out the `Origin` header. For extra protection, add a **Rate limiting rule** for the worker route in the Cloudflare dashboard, for example 100 requests per minute per IP.

Rate limiting rules are configured per zone (a domain added to your Cloudflare account), so they apply when the worker runs on a route or custom domain in that zone. For a plain `workers.dev` address, the alternative is the Workers Rate Limiting binding (`[[ratelimits]]` in `wrangler.toml` plus a check in `src/index.js`), which is a code change.

## Logs

Stream live requests, statuses and errors from the deployed worker:

```bash
cd worker
npx wrangler tail
```

## Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `403 {"status_message":"Origin not allowed"}` | The page's origin is not in `ALLOWED_ORIGINS`: another port, `127.0.0.1`, a LAN address, a fork on another GitHub account, or an entry with a path in it | Add the exact origin to `ALLOWED_ORIGINS` and run `npx wrangler deploy`. See [Allowed origins](#allowed-origins). |
| `404 {"status_message":"Not found"}`, and the app shows "We couldn't find what you were looking for." | The path is not in `ALLOWED_PATHS`. For example, the TV Series hub, Anime hub, TV details and search after pulling the TV changes without redeploying: the older worker had no `/tv/...`, `/discover/tv`, `/search/tv`, `/genre/tv/list` or `/trending/tv/...` | Redeploy with `cd worker && npx wrangler deploy`, then check with `curl -i "$PROXY/tv/popular"` |
| `405 {"status_message":"Method not allowed"}` | A method other than `GET` or `OPTIONS`, including `HEAD` from `curl -I` | Use `GET` (`curl -i`) |
| `500 {"status_message":"Proxy is missing TMDB credentials"}` | No secret on the deployed worker, or no `worker/.dev.vars` when running `wrangler dev` | `npx wrangler secret put TMDB_API_KEY`, or create `worker/.dev.vars` and restart `npx wrangler dev` |
| `401` from TMDB, and the app shows "The movie service rejected our credentials. Check the API key configured on the proxy." | Wrong or revoked key, a v4 token stored as `TMDB_API_KEY`, or a v3 key stored as `TMDB_READ_TOKEN`. With a direct key, `REACT_APP_API_KEY` is wrong. | Store the right value with `npx wrangler secret put ...` (see [Rotating the key](#rotating-the-key)) |
| CORS error in the browser console, and the app shows "Something went wrong while loading movies. Check your connection and try again." | Usually the 403 above (it has no CORS headers, so the browser hides the status). Also: a typo or `http`/`https` mix-up in `REACT_APP_TMDB_PROXY_URL`, a worker that isn't deployed, or a new custom request header not in `Access-Control-Allow-Headers` | Check the request in the DevTools Network tab, then repeat it with `curl -i -H "Origin: <your origin>" ...` |
| The app shows "TMDB is not configured" | Neither `REACT_APP_TMDB_PROXY_URL` nor `REACT_APP_API_KEY` was set when the dev server started or the bundle was built | Set one in `.env.local` and restart `npm start`. For GitHub Pages, set `TMDB_PROXY_URL` and rerun the workflow. See [environment.md](environment.md). |
| The app still uses the old URL after editing `.env.local` | The dev server reads env files only at start | Stop it and run `npm start` again |
