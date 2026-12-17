# CineScope 🎬

A movie and TV discovery app built with React, MUI and MobX on top of the [TMDB API](https://developer.themoviedb.org/), deployed to GitHub Pages.

**Live:** https://jamesnjovu.github.io/react-movies

## Features

- **Home** – rotating hero with trending movies and shows and their trailers, genre shortcuts, and rows for Trending Movies, Trending TV Series, Popular Anime Series, Popular, Now Playing, Top Rated and Upcoming
- **Movies, TV Series and Anime** – a hub page for each in the header, with its own hero, genre shortcuts and rows. Movies: trending, popular, now playing, top rated, upcoming, free to stream and free classics. TV Series: trending, popular, airing today, on the air and top rated. Anime: popular and top rated series and movies, plus what's airing this week. "See all" on any row opens the full list with infinite scrolling.
- **Search** – live, debounced search across movies and TV from the header with infinite scrolling results
- **Discover** – switch between movies and TV series, filter by genre, year, minimum rating and where to watch, and sort by popularity, rating, newest, box office (movies) or title. Filters live in the URL, so you can share them.
- **Movie details** – backdrop hero, certification, runtime, genres, user score, tagline, director and writers, an in-app YouTube trailer, a muted trailer preview playing behind the hero on larger screens, top cast, recommendations, where to watch (streaming, rent or buy for your region), budget, revenue and more
- **TV details** – backdrop hero with a trailer preview, content rating, years on air, season and episode counts, genres, user score, creators, the next episode's air date, a season picker listing every episode (still, air date, runtime, rating and synopsis), top cast with episode counts, recommendations, where to watch, networks and more
- **Watch full movies (legally)**
  - Public-domain classics play in the app through the [Internet Archive](https://archive.org/details/feature_films) player ("Watch full movie · Free"), and a *Free Classics* row on the home page lists them. Only Archive copies that carry a public domain or Creative Commons license, with a title and year matching the movie, are used.
  - For everything else, a "Watch now" button opens the best legal option in your region (free with ads, subscription, rent or buy), using TMDB / JustWatch data.
  - A *Free to Stream* row and a "Where to watch" filter on Discover help find movies you can watch at no cost.
- **People** – biography, age, place of birth and a combined movie and TV filmography for cast and crew (talk and news show appearances are left out)
- **My Library** – favorites, watchlist and recently viewed movies and shows, saved in your browser and synced across tabs. Liked movies from the old version move into favorites automatically.
- **Seasonal effects** – snow in winter, blossom petals in spring, fireflies in summer and falling leaves in autumn. The season follows your hemisphere, guessed from your time zone, and a picker in the header lets you choose a season or turn the effect off. Your choice is saved in the browser, and the effect is skipped when your device prefers reduced motion.
- Dark, responsive UI with skeleton loaders, error and empty states, toasts, a share button and keyboard-accessible controls
- Hash-based routing (`/#/movie/123`, `/#/tv/1399`), so deep links and page refreshes work on GitHub Pages

## Getting started

1. **Install** with Node 20 (the version the deploy workflow uses):

   ```bash
   npm install
   ```

2. **Configure TMDB access.** Copy the template and fill in **one** option:

   ```bash
   cp .env.example .env.local
   ```

   - `REACT_APP_TMDB_PROXY_URL`: the URL of your TMDB proxy worker (recommended). The API key stays on the worker. To set one up, see [docs/tmdb-proxy.md](docs/tmdb-proxy.md).
   - `REACT_APP_API_KEY`: a TMDB v3 key, for local development only. Every `REACT_APP_*` value ends up in the public JavaScript bundle.

   Details: [docs/environment.md](docs/environment.md).

3. **Run it** at http://localhost:3000. Keep port 3000: it is the local origin the worker allows.

   ```bash
   npm start
   ```

4. **Deploy** by merging into `main`. GitHub Actions builds the site and publishes it to GitHub Pages, using the `TMDB_PROXY_URL` repository variable or secret. See [docs/deployment.md](docs/deployment.md).

> **Already running the worker?** The TV Series, Anime and TV details pages added endpoints to the worker's allowlist. Redeploy it after pulling with `cd worker && npx wrangler deploy`, or TV requests get a 404 from the proxy.

## Documentation

- [Environment variables](docs/environment.md): every variable, how env files load, and setting the worker URL locally and in GitHub Actions
- [TMDB proxy](docs/tmdb-proxy.md): deploying and testing the Cloudflare Worker that keeps the TMDB key secret, its endpoint allowlist, key rotation and troubleshooting
- [Deployment](docs/deployment.md): GitHub Pages, `homepage`, why `HashRouter`, and the release checklist
- [Architecture](docs/architecture.md): folder structure, routes, data layer, state, extending sections and categories, legal watch options, seasonal effects
- [Development](docs/development.md): scripts, tests, lint rules, branches and pull requests

---

This product uses the TMDB API but is not endorsed or certified by TMDB.
