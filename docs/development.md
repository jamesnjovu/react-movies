# Development

## Prerequisites

- **Node.js 20.** That is what the deploy workflow uses (`actions/setup-node` with `node-version: 20`). `package.json` has no `engines` field and there is no `.nvmrc`, so newer versions may work, but CI builds with 20.
- **npm.** `package-lock.json` is committed. Use `npm ci` for a clean install that matches the lock file.
- **TMDB access:** a proxy URL or a v3 API key (see [environment.md](environment.md)).
- **Optional:** a Cloudflare account, to deploy or run the worker (see [tmdb-proxy.md](tmdb-proxy.md)).

## Set up

```bash
git clone https://github.com/jamesnjovu/react-movies.git
cd react-movies
npm install
cp .env.example .env.local   # then fill in one of the options
npm start
```

The dev server opens http://localhost:3000. Keep it on port 3000 when you use the worker (see [environment.md](environment.md#use-the-worker-locally)). Restart it after any change to an env file.

## Scripts

| Command | Description |
| --- | --- |
| `npm start` | Start the dev server at http://localhost:3000 with live reload |
| `npm run build` | Build a production bundle into `build/` |
| `npm test` | Run the tests in watch mode |
| `npm run deploy` | Build (through `predeploy`) and publish `build/` to the `gh-pages` branch with the `gh-pages` package (see [deployment.md](deployment.md#option-b-from-your-machine)) |
| `npm run eject` | CRA's one-way eject. Don't run it. |

## Tests

- Jest runs through `react-scripts test` in a jsdom environment.
- Test files are named `*.test.js` and sit next to the code they test: `src/app/utils/format.test.js`, `media.test.js`, `routes.test.js`, `season.test.js`, `src/app/store/movieStore.test.js` and `src/app/layout/components/BackButton.test.js`.
- Run them once, as CI would:

  ```bash
  CI=true npm test -- --watchAll=false
  ```

- Run a single file:

  ```bash
  CI=true npm test -- --watchAll=false src/app/utils/media.test.js
  ```

- `npm test` without arguments starts watch mode, which reruns tests as you edit.
- `npm test` does not read `.env.local` (see [environment.md](environment.md#how-create-react-app-loads-env-files)), so tests run with no TMDB configuration. Keep them off the network: test helpers, stores and components with stubbed data.
- There is no `src/setupTests.js`. A component test that needs Testing Library's DOM matchers imports them itself with `import "@testing-library/jest-dom";` (as `BackButton.test.js` does), or you can add that line to a new `src/setupTests.js`, which CRA runs before every test file.

## Lint and build

- ESLint uses CRA's `react-app` and `react-app/jest` configs (`eslintConfig` in `package.json`). Warnings show in the terminal and the browser console while `npm start` runs.
- When `CI=true`, `npm run build` treats every ESLint warning as an error. GitHub Actions sets `CI=true` on every runner, so the deploy workflow's `npm run build` fails on any warning. Check locally before you push:

  ```bash
  CI=true npm run build
  ```

## Branches and pull requests

1. Start from an up-to-date `origin/main`. Your local `main` may be behind GitHub, so branch from the remote:

   ```bash
   git fetch origin
   git switch -c feature/<name> origin/main
   ```

2. Commit, push and open a pull request into `main`:

   ```bash
   git push -u origin feature/<name>
   gh pr create --base main
   ```

3. Before merging, go through the [release checklist](deployment.md#release-checklist): tests, `CI=true npm run build`, and a worker redeploy if the change adds TMDB endpoints.
4. **Merging into `main` deploys the site straight away.** There is no staging site and no pull request CI. The only workflow is the deploy, so run the checks yourself before merging.

## Working on the worker

The worker in `worker/` is deployed separately from the site. To run it locally next to the app, see [tmdb-proxy.md, Run the worker locally](tmdb-proxy.md#run-the-worker-locally).
