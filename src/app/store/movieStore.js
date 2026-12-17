import { makeAutoObservable } from "mobx";
import { mediaType, sameItem } from "../utils/media";

const KEYS = {
    favorites: 'cinescope:favorites',
    watchlist: 'cinescope:watchlist',
    recent: 'cinescope:recent',
    tvProgress: 'cinescope:tvProgress',
};
const LEGACY_LIKED_KEY = 'bptn-Liked1-movie';
const MAX_RECENT = 20;

// Only keep what the cards need, so localStorage stays small. Entries saved before TV
// support have no media_type and are movies.
const slim = (item) => ({
    id: item.id,
    media_type: mediaType(item),
    title: item.title ?? item.name,
    poster_path: item.poster_path,
    backdrop_path: item.backdrop_path,
    vote_average: item.vote_average,
    release_date: item.release_date ?? item.first_air_date,
});

const read = (key) => {
    try {
        const value = JSON.parse(localStorage.getItem(key));
        return Array.isArray(value) ? value : null;
    } catch (_e) {
        return null;
    }
};

const readObject = (key) => {
    try {
        const value = JSON.parse(localStorage.getItem(key));
        return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    } catch (_e) {
        return {};
    }
};

const write = (key, value) => {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch (_e) {
        // Storage can be unavailable (private mode, quota); the in-memory state still works.
    }
};

export default class MovieStore {
    favorites = [];
    watchlist = [];
    recent = [];
    tvProgress = {};
    toast = null;

    constructor() {
        makeAutoObservable(this);
        this.load();
        window.addEventListener('storage', (e) => {
            if (Object.values(KEYS).includes(e.key)) this.load();
        });
    }

    load = () => {
        // Liked movies from the previous version of the app become favorites.
        this.favorites = (read(KEYS.favorites) || read(LEGACY_LIKED_KEY) || []).map(slim);
        this.watchlist = (read(KEYS.watchlist) || []).map(slim);
        this.recent = (read(KEYS.recent) || []).map(slim);
        this.tvProgress = readObject(KEYS.tvProgress);
    }

    notify = (message) => {
        this.toast = { message, key: Date.now() };
    }

    clearToast = () => {
        this.toast = null;
    }

    // Movies and shows can share an id, so items are matched on media type + id.
    isFavorite = (item) => this.favorites.some(m => sameItem(m, item));

    isInWatchlist = (item) => this.watchlist.some(m => sameItem(m, item));

    toggleFavorite = (item) => {
        const entry = slim(item);
        if (this.isFavorite(entry)) {
            this.favorites = this.favorites.filter(m => !sameItem(m, entry));
            this.notify(`Removed "${entry.title}" from favorites`);
        } else {
            this.favorites = [entry, ...this.favorites];
            this.notify(`Added "${entry.title}" to favorites`);
        }
        write(KEYS.favorites, this.favorites);
    }

    toggleWatchlist = (item) => {
        const entry = slim(item);
        if (this.isInWatchlist(entry)) {
            this.watchlist = this.watchlist.filter(m => !sameItem(m, entry));
            this.notify(`Removed "${entry.title}" from your watchlist`);
        } else {
            this.watchlist = [entry, ...this.watchlist];
            this.notify(`Added "${entry.title}" to your watchlist`);
        }
        write(KEYS.watchlist, this.watchlist);
    }

    addRecent = (item) => {
        const entry = slim(item);
        this.recent = [entry, ...this.recent.filter(m => !sameItem(m, entry))].slice(0, MAX_RECENT);
        write(KEYS.recent, this.recent);
    }

    clearList = (list) => {
        this[list] = [];
        write(KEYS[list], []);
    }

    getLastWatchedEpisode = (showId) => this.tvProgress[String(showId)] || null;

    setLastWatchedEpisode = (showId, season, episode, name = '') => {
        if (showId == null || season == null || episode == null) return;
        this.tvProgress = {
            ...this.tvProgress,
            [String(showId)]: { season, episode, name },
        };
        write(KEYS.tvProgress, this.tvProgress);
    }
}
