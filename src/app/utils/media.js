// Helpers for working with movies and TV shows side by side. TMDB uses different
// field names for each (title / name, release_date / first_air_date), and the same
// numeric id can belong to both a movie and a show, so identity is type + id.

import { year } from "./format";

// Gives every TMDB item the fields the movie components expect.
export const normalize = (item, type) => ({
    ...item,
    media_type: type || item.media_type || 'movie',
    title: item.title ?? item.name,
    release_date: item.release_date ?? item.first_air_date,
});

export const mediaType = (item) => (item && item.media_type) || 'movie';

export const mediaPath = (item) => `/${mediaType(item)}/${item.id}`;

export const mediaKey = (item) => `${mediaType(item)}:${item.id}`;

export const sameItem = (a, b) => Boolean(a && b) && a.id === b.id && mediaType(a) === mediaType(b);

// Merges TMDB pages fetched in parallel (e.g. movie and TV search results for the same page).
export const mergePages = (pages) => ({
    page: pages[0]?.page ?? 1,
    results: pages
        .flatMap(p => p.results || [])
        .sort((a, b) => (b.popularity || 0) - (a.popularity || 0)),
    total_pages: Math.max(0, ...pages.map(p => p.total_pages || 0)),
    total_results: pages.reduce((sum, p) => sum + (p.total_results || 0), 0),
});

// "2008–2013" for a finished show, "2019–present" for one still running, "2015" when it
// started and ended in the same year.
export const tvYearRange = (show) => {
    const start = year(show.first_air_date);
    if (!start) return '';
    const finished = ['Ended', 'Canceled'].includes(show.status) && show.last_air_date;
    const end = finished ? year(show.last_air_date) : 'present';
    return end === start ? start : `${start}–${end}`;
};

// Regular seasons in order, with Specials (season 0) last.
export const orderSeasons = (seasons = []) => [...seasons].sort((a, b) => {
    if (a.season_number === 0) return 1;
    if (b.season_number === 0) return -1;
    return a.season_number - b.season_number;
});

// The season to open first: the one with the latest aired episode, else the first regular season.
export const defaultSeason = (show) => {
    const seasons = orderSeasons(show.seasons);
    const latest = show.last_episode_to_air?.season_number;
    if (seasons.some(s => s.season_number === latest)) return latest;
    return seasons[0]?.season_number ?? null;
};
