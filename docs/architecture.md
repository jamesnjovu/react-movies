# Architecture

CineScope is a single-page React app with no backend of its own. It talks to TMDB through a Cloudflare Worker ([tmdb-proxy.md](tmdb-proxy.md)), to the Internet Archive for free films, and to YouTube for trailers.

**Stack:** React 18, Create React App 5 (`react-scripts` 5.0.1), MUI v5 with Emotion, MobX 6 with `mobx-react-lite`, React Router v6 (`HashRouter`), axios. Jest and Testing Library come with CRA.

## Folder structure

```
.github/workflows/deploy.yml   builds and publishes to gh-pages on every push to main
public/                        index.html, icons, manifest
src/
  index.js                     root render: MobX store contexts, MUI theme, CssBaseline, HashRouter
  app/
    App.js                     layout shell (header, footer, toaster, seasonal effect) and routes
    theme.js                   dark MUI theme
    api/
      movie_agent.js           TMDB client (proxy or direct key), SECTIONS, list helpers
      archive.js               Internet Archive search and matching for free films
    store/
      store.js                 store instances, React contexts, useStore() and useSeason()
      movieStore.js            favorites, watchlist, recently viewed, toasts
      seasonStore.js           seasonal effect preference
    hooks/useAsync.js          useAsync, usePaginated, useDebounce, useDocumentTitle
    utils/
      format.js                dates, runtime, money, rating colours, trailer pick, viewer region
      media.js                 movie and TV identity, normalize, page merging, TV seasons
      routes.js                which routes have a full-bleed hero
      season.js                hemisphere and season detection
    layout/
      components/              shared UI (see below)
      main/                    one file per page
worker/
  src/index.js                 Cloudflare Worker TMDB proxy
  wrangler.toml                worker name, entry point, ALLOWED_ORIGINS
docs/                          this documentation
```

Shared components in `src/app/layout/components/`:

| File | What it is |
| --- | --- |
| `Header.js` | App bar with the navigation (`NAV`: Home, Movies, TV Series, Anime, Discover, My Library), the search box and the season picker |
| `HeroBanner.js` | Rotating hero for a list of movies and shows, with a trailer button |
| `BackdropTrailer.js` | Muted trailer preview behind a details hero |
| `MovieRow.js` | Horizontally scrolling row with an optional "See all" link |
| `MovieGrid.js` | Responsive card grid with infinite scrolling (`IntersectionObserver`) |
| `MovieCard.js`, `RatingBadge.js` | Poster card for any normalized item, and its score badge |
| `SectionRows.js` | `CategoryRow`, `FreeToStreamRow`, `FreeClassicsRow`, `GenreChips`, shared by the home page and the hubs |
| `DetailParts.js` | Building blocks shared by the movie and TV details pages: hero, cast card, where to watch, facts, share, skeleton |
| `LibraryButtons.js` | Favorite and watchlist toggles |
| `TrailerDialog.js`, `FullMovieDialog.js` | YouTube trailer player, and the Internet Archive full-film player |
| `BackButton.js` | Back button that falls back to a given page when there is no earlier in-app page |
| `StateViews.js` | `EmptyState` and `ErrorState` |
| `SeasonalEffect.js` | Canvas with the seasonal particles |
| `Toaster.js`, `ScrollToTop.js`, `Footer.js` | Toasts from the store, scroll reset on navigation, TMDB attribution |

## Routes

All routes are in [`src/app/App.js`](../src/app/App.js). Every page except `Home` is lazy-loaded. URLs use the hash, for example `https://jamesnjovu.github.io/react-movies/#/tv/1399` (see [deployment.md](deployment.md#why-hashrouter)).

| Route | Page | Shows |
| --- | --- | --- |
| `/` | `Home` | Hero of trending movies and shows, movie genre chips, Continue exploring (recently viewed), Trending Movies, Trending TV Series, Popular Anime Series, Your Watchlist (when not empty), Free to Stream, Popular, Now Playing, Top Rated, Upcoming, Free Classics |
| `/movies` | `SectionPage section="movies"` | Movies hub: hero, genre chips, a row per category, plus Free to Stream and Free Classics |
| `/series` | `SectionPage section="series"` | TV Series hub |
| `/anime` | `SectionPage section="anime"` | Anime hub (no genre chips) |
| `/movies/:category`, `/series/:category`, `/anime/:category` | `CategoryPage` | Full infinite-scrolling list for one category. An unknown category redirects to the hub. |
| `/discover` | `Discover` | Filters kept in the query string: `type=tv` (movies when absent), `genres` (comma separated ids), `sort`, `year`, `rating`, `watch` (`free`, `stream` or `rent`) |
| `/search?q=...` | `Search` | Movie and TV results merged by popularity, infinite scrolling |
| `/movie/:id` | `MovieDetails` | Movie details, trailer, cast, where to watch, free full film when available |
| `/tv/:id` | `TvDetails` | Show details, trailer, season picker with episodes, cast, where to watch |
| `/person/:id` | `PersonDetails` | Biography and combined movie and TV credits (talk and news shows left out) |
| `/library?tab=...` | `Library` | `favorites` (default), `watchlist` or `recent` |
| `/liked` | redirect | Goes to `/library` (the old URL) |
| `*` | `NotFound` | 404 page |

The hub and category routes are keyed by section, so switching between sections starts each page fresh.

Pages with a full-bleed hero sit under a transparent header. [`src/app/utils/routes.js`](../src/app/utils/routes.js) lists them: `/`, `/movies`, `/series`, `/anime`, and anything under `/movie/` or `/tv/`. Other pages get a toolbar spacer. Update `HERO_PATHS` or `HERO_PREFIXES` (and `routes.test.js`) when you add a page with a hero.

## Data layer

### `src/app/api/movie_agent.js`

- **Client.** One axios instance with a 15 second timeout. Its base URL is `REACT_APP_TMDB_PROXY_URL` when set, otherwise `https://api.themoviedb.org/3` with `api_key` added to every request (see [environment.md](environment.md)). `isConfigured` is `true` when either variable is set.
- **Images.** `imageUrl(path, size = 'w500')` builds `https://image.tmdb.org/t/p/<size><path>`. Images don't go through the proxy.
- **Helpers.**
  - `get(url, params)` returns the response body.
  - `list(url, params, type)` fetches a TMDB page and runs every result through `normalize`. Without `type`, each item keeps its own `media_type` (used by `/trending/all` and combined credits).
  - `discover(type, params)` is `list('/discover/<type>')` with `include_adult: false`.
  - `fromList(url, type)` turns a plain list endpoint into a `fetch(page)` function.
  - Details calls use `append_to_response`, so a details page is one request. `normalizeDetails` also normalizes `recommendations` and `similar`.
- **Exports.** The default export `agents` has `Movies` (`category`, `discover`, `search`, `genres`, `videos`, `details`), `Tv` (the same plus `season(id, number)`), `People.details`, `trendingAll` (movies and shows only), `videos(item)` (movie or TV by media type) and `searchAll` (movie and TV search for the same page, merged). Named exports: `SECTIONS`, `isConfigured`, `imageUrl`.

### `SECTIONS`

`SECTIONS` drives the Movies, TV Series and Anime hubs, their "See all" pages and the home page rows:

```js
SECTIONS.series = {
    label: 'TV Series',        // page title and section label
    path: '/series',           // hub route; categories live at `${path}/${category}`
    type: 'tv',                // optional: shows genre chips for this media type
    eyebrow: 'Popular anime',  // optional: hero label, default "Trending now"
    categories: {
        trending: { title: 'Trending TV Series', fetch: fromList('/trending/tv/week', 'tv') },
        popular: { title: 'Popular', fetch: fromList('/tv/popular', 'tv') },
        // ...
    },
};
```

- Each category's `fetch(page)` resolves to a TMDB page: `{ page, results, total_pages, total_results }`, with normalized results.
- The **first** category feeds the hub's hero and is also its first row. Rows follow the key order.
- `movies`: `trending`, `popular`, `now_playing`, `top_rated`, `upcoming`.
- `series`: `trending`, `popular`, `airing_today`, `on_the_air`, `top_rated`.
- `anime`: `series`, `airing`, `movies`, `top_series`, `top_movies`. All use `/discover` with `with_genres=16` (Animation) and `with_original_language=ja`. "Airing This Week" uses `air_date.gte` today and `air_date.lte` seven days ahead. The top-rated lists require at least 200 votes (series) or 300 (movies). The anime section has no `type`, so its hub shows no genre chips.
- The Movies hub adds the Free to Stream row after the first row and Free Classics at the end (in `SectionPage.js`, for `movies` only).

### `src/app/utils/media.js`: media type and id

TMDB uses different field names for movies and shows, and the same numeric id can belong to both a movie and a show. So:

- `normalize(item, type)` sets `media_type` (the given type, else the item's own, else `'movie'`), `title` (from `name` for shows) and `release_date` (from `first_air_date`). The original fields stay. Components then treat movies and shows alike.
- Identity is always **media type + id**: `mediaKey(item)` is `'tv:1399'`, `sameItem(a, b)` compares both, `mediaPath(item)` is `/tv/1399`. An item with no `media_type` is a movie (data saved before TV support).
- Also: `mergePages` (search), `tvYearRange` ("2019–present"), `orderSeasons` (Specials last) and `defaultSeason` (the season with the latest aired episode).

### Hooks and errors

- `useAsync(fn, deps)` returns `{ data, loading, error, retry }`.
- `usePaginated(fetchPage, deps)` returns `{ items, loading, error, loadMore, retry, totalResults, hasMore }`. It drops duplicates by `mediaKey` and stops at page 500, TMDB's limit.
- `useDebounce(value, delay = 350)` and `useDocumentTitle(title)` (sets `<title> · CineScope`).
- Page-level failures render `ErrorState`: "TMDB is not configured" when `isConfigured` is false, a credentials message for 401, "We couldn't find what you were looking for." for 404, and a generic message with a retry button otherwise. Rows (`CategoryRow`, `FreeToStreamRow`, `FreeClassicsRow`) hide themselves when they fail.

## State

Two MobX stores, created once in [`src/app/store/store.js`](../src/app/store/store.js) and provided through React context in `src/index.js`. Components read them with `useStore()` and `useSeason()` and are wrapped in `observer`.

- **`MovieStore`** (`movieStore.js`): `favorites`, `watchlist`, `recent` (newest first, at most 20) and the current `toast`. Items are stored "slim": `id`, `media_type`, `title`, `poster_path`, `backdrop_path`, `vote_average`, `release_date`. The details pages add the item to `recent` when they load.
- **`SeasonStore`** (`seasonStore.js`): `seasonPreference` and `detectedSeason`, with `activeSeason` computed from them (`null` when the effect is off).

Both stores reload when another tab changes one of their keys (the `storage` event), so tabs stay in sync. Storage errors (private mode, full quota) are ignored and the in-memory state keeps working.

Browser storage keys:

| Key | Storage | Written by | Contents |
| --- | --- | --- | --- |
| `cinescope:favorites` | localStorage | `MovieStore` | Array of slim items |
| `cinescope:watchlist` | localStorage | `MovieStore` | Array of slim items |
| `cinescope:recent` | localStorage | `MovieStore` | Array of slim items, newest first, at most 20 |
| `bptn-Liked1-movie` | localStorage | Nobody (read only) | Liked movies from the old version. Used as favorites when `cinescope:favorites` is missing. Never written or removed. |
| `cinescope:season` | localStorage | `SeasonStore` | `auto` (default), `winter`, `spring`, `summer`, `autumn` or `off` |
| `cinescope:archive:v2` | **sessionStorage** | `src/app/api/archive.js` | Map of TMDB movie id to Internet Archive identifier, or `null` when there is no free copy. Lasts for the browser tab's session. |

## How to extend

### Add a category to a section

1. Add an entry to `SECTIONS.<section>.categories` in `movie_agent.js`:

   ```js
   classics: {
       title: 'Classic Anime Movies',
       fetch: (page = 1) => discover('movie', { ...ANIME, 'primary_release_date.lte': '1999-12-31', page }),
   },
   ```

2. That's it for the hub: it gets a row, and its "See all" link opens `/<section path>/<key>` (for example `/#/anime/classics`) with infinite scrolling. Put it first only if it should feed the hero.
3. To show it on the home page too, add `<CategoryRow section="anime" category="classics" />` in `src/app/layout/main/Home.js`.
4. If it calls an endpoint the worker doesn't allow yet, see [Add a TMDB call](#add-a-tmdb-call).

### Add a new section

1. Add a `SECTIONS` entry in `movie_agent.js` with `label`, `path`, `categories` and, if it has a single media type, `type` (for genre chips) and optionally `eyebrow`.
2. Add two routes in `src/app/App.js`, keyed by the section like the others:

   ```jsx
   <Route path="kids" element={<SectionPage key="kids" section="kids" />} />
   <Route path="kids/:category" element={<CategoryPage key="kids" section="kids" />} />
   ```

3. Add a `NAV` entry (route, label, icon) in `src/app/layout/components/Header.js`.
4. Add the path to `HERO_PATHS` in `src/app/utils/routes.js`, since hubs have a hero, and extend `routes.test.js`.
5. Optionally add rows to the home page with `CategoryRow`.
6. Allowlist any new endpoints in the worker and redeploy it (next section).

### Add a TMDB call

1. Add a method in `movie_agent.js`. Use `list(url, params, type)` for list endpoints so items are normalized, `discover(type, params)` for discover queries, and `get` with `append_to_response` for details.
2. Add a matching pattern to `ALLOWED_PATHS` in `worker/src/index.js`, test it through `npx wrangler dev`, and redeploy the worker **before** merging. Full steps: [tmdb-proxy.md, Adding an endpoint](tmdb-proxy.md#adding-an-endpoint).

## Watching legally

The app only links to or embeds legal sources.

### Internet Archive (free full films)

[`src/app/api/archive.js`](../src/app/api/archive.js) searches the Archive's [`feature_films`](https://archive.org/details/feature_films) collection with `advancedsearch.php`. That collection also holds unlicensed uploads, so the rules are strict:

- **License.** The item's `licenseurl` must be a Creative Commons URL under `creativecommons.org/publicdomain/` (public domain mark, CC0) or `creativecommons.org/licenses/`. Items without a license URL are skipped.
- **Year.** Only movies released in **1995 or earlier** (`MAX_YEAR`) are looked up, because almost everything in the collection is old and newer films cause false matches.
- **Match.** The normalized title (lower case, no year in brackets, `&` as "and", no punctuation, no "the", "a" or "an") must equal the movie's title or original title, and the Archive year must be within one year of the TMDB release year. Undated items are skipped.
- **Player.** A match shows "Watch full movie · Free" on the movie page, which opens the Archive's embeddable player (`https://archive.org/embed/<identifier>`) in `FullMovieDialog`. TV shows are not looked up.
- **Free Classics row.** Searches the collection for 1920 to 1980, sorted by downloads, keeps openly licensed and dated items, matches each one to TMDB with `/search/movie` and the year, and shows up to 20.
- **Cache.** Results, including "no copy", are kept in sessionStorage under `cinescope:archive:v2`. A failed Archive request is not cached, so it is retried later. Bump the version in `CACHE_KEY` whenever the matching rules change, so old results are not reused.

### Where to watch (JustWatch data from TMDB)

- Details pages request `watch/providers` and pick the viewer's region from `navigator.language` (`en-GB` gives `GB`; no region gives `US`). If TMDB has no data for that region, the US data is used.
- `bestOffer` picks the cheapest option in this order: free, with ads, subscription (`flatrate`), rent, buy. Within it, the provider with the lowest `display_priority` wins. The details page's main button is labelled after it (for example "Watch free on Tubi" or "Stream on Netflix") and opens TMDB's watch page for the title (`link` in the provider data). On a movie page, a free Archive copy takes the button's place.
- The "Where to watch" panel lists providers per category and credits "Availability data by JustWatch."
- The Free to Stream row and the Discover "Where to watch" filter use `/discover` with `watch_region` and `with_watch_monetization_types`: `free|ads` for free, `flatrate` for subscription, `rent|buy` for rent or buy.

### Trailers

Trailers come from TMDB's video list. `pickTrailer` prefers an official YouTube trailer, then any trailer, then a teaser, then any YouTube video. They play from `youtube-nocookie.com`: in `TrailerDialog`, and as a muted preview behind the details hero (`BackdropTrailer`), which only runs on medium and larger screens and is skipped when the device prefers reduced motion or has Save-Data on.

## Seasonal effects

- **Detection** ([`src/app/utils/season.js`](../src/app/utils/season.js)). The hemisphere is guessed from the browser's IANA time zone (`Intl.DateTimeFormat().resolvedOptions().timeZone`): zones starting with `Australia/`, `Antarctica/` or `America/Argentina/`, plus a list of other southern zones, count as south. Anything else, including an unknown zone, counts as north. Seasons are meteorological (December to February is winter in the north), and the south is two seasons ahead.
- **Preference** (`SeasonStore`). `auto` (the detected season), a fixed season, or `off`, picked in the header and saved as `cinescope:season`. The detected season is checked again when a tab becomes visible, so a tab left open across a season boundary updates.
- **Drawing** (`SeasonalEffect.js`). A full-window canvas: snow in winter, blossom petals in spring, fireflies in summer, falling leaves in autumn. It sits in the background, behind images, text and every overlay (`z-index: -1`), so it only shows over the bare page background, and it ignores pointer events. Anything given its own background colour covers it. The animation stops while the tab is hidden. Nothing is rendered when the preference is `off` or the device prefers reduced motion (`prefers-reduced-motion: reduce`).

## Testing

Tests are Jest files named `*.test.js`, next to the code they test, for example `src/app/utils/media.test.js` and `src/app/store/movieStore.test.js`. How to run them and what CI expects: [development.md](development.md#tests).
