import { makeAutoObservable } from "mobx";
import { SEASONS, seasonFor } from "../utils/season";

const KEY = 'cinescope:season';

export const SEASON_PREFERENCES = ['auto', ...SEASONS, 'off'];

const readPreference = () => {
    try {
        const value = localStorage.getItem(KEY);
        return SEASON_PREFERENCES.includes(value) ? value : 'auto';
    } catch (_e) {
        return 'auto';
    }
};

const writePreference = (value) => {
    try {
        localStorage.setItem(KEY, value);
    } catch (_e) {
        // Storage can be unavailable (private mode, quota); the in-memory state still works.
    }
};

export default class SeasonStore {
    seasonPreference = 'auto';
    detectedSeason = seasonFor();

    constructor() {
        makeAutoObservable(this);
        this.load();
        window.addEventListener('storage', (e) => {
            if (e.key === KEY) this.load();
        });
        // A tab can stay open across a season boundary, so check again when it comes back into view.
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') this.detect();
        });
    }

    // The season to draw: null when effects are off.
    get activeSeason() {
        if (this.seasonPreference === 'off') return null;
        return this.seasonPreference === 'auto' ? this.detectedSeason : this.seasonPreference;
    }

    load = () => {
        this.seasonPreference = readPreference();
        this.detect();
    }

    detect = () => {
        this.detectedSeason = seasonFor();
    }

    setSeasonPreference = (value) => {
        if (!SEASON_PREFERENCES.includes(value)) return;
        this.seasonPreference = value;
        writePreference(value);
    }
}
