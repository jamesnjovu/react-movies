import axios from "axios";
import { isoDate } from "../utils/format";
import { mediaType, mergePages, normalize } from "../utils/media";

// Two ways to reach TMDB:
//  1. REACT_APP_TMDB_PROXY_URL - a small proxy (see /worker) that keeps the API key
//     on the server. Use this for anything deployed (e.g. GitHub Pages).
//  2. REACT_APP_API_KEY - the key is sent straight from the browser. Only use this
//     for local development: anything in a static bundle is visible to everyone.
const PROXY_URL = (process.env.REACT_APP_TMDB_PROXY_URL || '').replace(/\/+$/, '');
const API_KEY = process.env.REACT_APP_API_KEY;

export const isConfigured = Boolean(PROXY_URL || API_KEY);
export const hasStreamProxy = Boolean(PROXY_URL);

const buildStreamQuery = (defaults, options = {}) => {
    const params = new URLSearchParams();
    Object.entries({ ...defaults, ...options }).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
            params.set(key, String(value));
        }
    });
    const qs = params.toString();
    return qs ? `?${qs}` : '';
};

const BASE_STREAM_PARAMS = {
    autoplay: 1,
    muted: 0,
    controls: 0,
    color: 'e50914',
    progress: 1,
    defaultSub: 'en',
};

const EPISODE_STREAM_PARAMS = {
    ...BASE_STREAM_PARAMS,
    skipIntro: 1,
    episodeSelector: 1,
    nextEpisode: 1,
};

export const streamMovieUrl = (id, options) => (
    PROXY_URL && id
        ? `${PROXY_URL}/stream/movie/${encodeURIComponent(id)}${buildStreamQuery(BASE_STREAM_PARAMS, options)}`
        : null
);

export const streamEpisodeUrl = (id, season, episode, options) => (
    PROXY_URL && id != null && season != null && episode != null
        ? `${PROXY_URL}/stream/movie/${encodeURIComponent(id)}/${encodeURIComponent(season)}/${encodeURIComponent(episode)}${buildStreamQuery(EPISODE_STREAM_PARAMS, options)}`
        : null
);

const request = axios.create({
    baseURL: PROXY_URL || 'https://api.themoviedb.org/3',
    params: PROXY_URL ? {} : { api_key: API_KEY },
    timeout: 15000,
});

const get = (url, params = {}) => request.get(url, { params }).then(res => res.data);

const IMG_BASE = 'https://image.tmdb.org/t/p/';

export const imageUrl = (path, size = 'w500') => (path ? `${IMG_BASE}${size}${path}` : null);

const normalizePage = (data, type) => ({
    ...data,
    results: (data.results || []).map(item => normalize(item, type)),
});

// A TMDB list endpoint with every item normalized. Without `type`, each item's own
// media_type is kept (trending/all, combined credits).
const list = (url, params, type) => get(url, params).then(data => normalizePage(data, type));

const discover = (type, params) => list(`/discover/${type}`, { include_adult: false, ...params }, type);

const normalizeDetails = (data, type) => ({
    ...normalize(data, type),
    recommendations: data.recommendations && normalizePage(data.recommendations, type),
    similar: data.similar && normalizePage(data.similar, type),
});

const fromList = (url, type) => (page = 1) => list(url, { page }, type);

const daysFromToday = (days) => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return isoDate(date);
};

const ANIME = { with_genres: 16, with_original_language: 'ja' };

// The Movies, TV Series and Anime hubs. Each category's fetch(page) resolves to a TMDB
// page: { page, results, total_pages, total_results }. The first category feeds the hub's
// hero banner; `eyebrow` is the hero's label (default "Trending now").
export const SECTIONS = {
    movies: {
        label: 'Movies',
        path: '/movies',
        type: 'movie',
        categories: {
            trending: { title: 'Trending Movies', fetch: fromList('/trending/movie/week', 'movie') },
            popular: { title: 'Popular', fetch: fromList('/movie/popular', 'movie') },
            now_playing: { title: 'Now Playing', fetch: fromList('/movie/now_playing', 'movie') },
            top_rated: { title: 'Top Rated', fetch: fromList('/movie/top_rated', 'movie') },
            upcoming: { title: 'Upcoming', fetch: fromList('/movie/upcoming', 'movie') },
        },
    },
    series: {
        label: 'TV Series',
        path: '/series',
        type: 'tv',
        categories: {
            trending: { title: 'Trending TV Series', fetch: fromList('/trending/tv/week', 'tv') },
            popular: { title: 'Popular', fetch: fromList('/tv/popular', 'tv') },
            airing_today: { title: 'Airing Today', fetch: fromList('/tv/airing_today', 'tv') },
            on_the_air: { title: 'On the Air', fetch: fromList('/tv/on_the_air', 'tv') },
            top_rated: { title: 'Top Rated', fetch: fromList('/tv/top_rated', 'tv') },
        },
    },
    anime: {
        label: 'Anime',
        path: '/anime',
        eyebrow: 'Popular anime',
        categories: {
            series: {
                title: 'Popular Anime Series',
                fetch: (page = 1) => discover('tv', { ...ANIME, sort_by: 'popularity.desc', page }),
            },
            airing: {
                title: 'Airing This Week',
                fetch: (page = 1) => discover('tv', {
                    ...ANIME,
                    sort_by: 'popularity.desc',
                    'air_date.gte': daysFromToday(0),
                    'air_date.lte': daysFromToday(7),
                    page,
                }),
            },
            movies: {
                title: 'Popular Anime Movies',
                fetch: (page = 1) => discover('movie', { ...ANIME, sort_by: 'popularity.desc', page }),
            },
            top_series: {
                title: 'Top Rated Anime Series',
                fetch: (page = 1) => discover('tv', {
                    ...ANIME, sort_by: 'vote_average.desc', 'vote_count.gte': 200, page,
                }),
            },
            top_movies: {
                title: 'Top Rated Anime Movies',
                fetch: (page = 1) => discover('movie', {
                    ...ANIME, sort_by: 'vote_average.desc', 'vote_count.gte': 300, page,
                }),
            },
        },
    },
};

const Movies = {
    category: (key, page = 1) => SECTIONS.movies.categories[key].fetch(page),
    discover: (params) => discover('movie', params),
    search: (query, page = 1, year) => list('/search/movie', { query, page, year, include_adult: false }, 'movie'),
    genres: () => get('/genre/movie/list').then(data => data.genres),
    videos: (id) => get(`/movie/${id}/videos`).then(data => data.results),
    details: (id) => get(`/movie/${id}`, {
        append_to_response: 'videos,credits,recommendations,similar,release_dates,watch/providers',
    }).then(data => normalizeDetails(data, 'movie')),
};

const Tv = {
    category: (key, page = 1) => SECTIONS.series.categories[key].fetch(page),
    discover: (params) => discover('tv', params),
    search: (query, page = 1) => list('/search/tv', { query, page, include_adult: false }, 'tv'),
    genres: () => get('/genre/tv/list').then(data => data.genres),
    videos: (id) => get(`/tv/${id}/videos`).then(data => data.results),
    details: (id) => get(`/tv/${id}`, {
        append_to_response: 'videos,aggregate_credits,recommendations,similar,content_ratings,watch/providers',
    }).then(data => normalizeDetails(data, 'tv')),
    season: (id, number) => get(`/tv/${id}/season/${number}`),
};

const People = {
    details: (id) => get(`/person/${id}`, { append_to_response: 'combined_credits' }).then(person => ({
        ...person,
        combined_credits: {
            cast: (person.combined_credits?.cast || []).map(credit => normalize(credit)),
            crew: (person.combined_credits?.crew || []).map(credit => normalize(credit)),
        },
    })),
};

// Trending movies and shows together, without people.
const trendingAll = (page = 1) => list('/trending/all/week', { page }).then(data => ({
    ...data,
    results: data.results.filter(item => item.media_type === 'movie' || item.media_type === 'tv'),
}));

// Videos for any movie or show.
const videos = (item) => (mediaType(item) === 'tv' ? Tv.videos(item.id) : Movies.videos(item.id));

// Searches movies and TV at once: the same page of each, merged by popularity.
const searchAll = (query, page = 1) => Promise.all([Movies.search(query, page), Tv.search(query, page)])
    .then(mergePages);

const agents = {
    Movies,
    Tv,
    People,
    trendingAll,
    videos,
    searchAll,
};

export default agents;
