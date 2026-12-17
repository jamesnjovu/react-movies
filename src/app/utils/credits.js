// Ranking for a person's filmography. TMDB's combined_credits lists every credit with the
// title's own popularity, so a one-episode guest spot in a huge show would outrank the
// person's main roles. TV credits are therefore weighted by how much of the show they did.

import { mediaKey, mediaType } from "./media";

// Talk (10767) and News (10763) shows: guest spots there would swamp the filmography.
const HIDDEN_TV_GENRES = [10767, 10763];

// Crew jobs that make a show the person's own work, whatever their episode count.
const OWNER_JOBS = ['Creator', 'Executive Producer'];

// Episodes from which a TV credit counts at the show's full popularity.
const FULL_WEIGHT_EPISODES = 10;

const isTv = (credit) => mediaType(credit) === 'tv';

const hidden = (credit) => isTv(credit)
    && (credit.genre_ids || []).some(id => HIDDEN_TV_GENRES.includes(id));

const popularity = (credit) => credit.popularity || 0;

// Popularity is log-scaled: it spans 1 to 1000+, and a raw value would let a famous show
// swamp a main role even after weighting. Movie order is unchanged by it.
const score = ({ credit, episodes, owner }) => {
    const base = Math.log1p(popularity(credit));
    if (!isTv(credit) || owner) return base;
    return base * Math.min(1, Math.max(episodes || 1, 1) / FULL_WEIGHT_EPISODES);
};

// One normalized media item per title, best first. Cast and crew credits for the same
// title merge into the first one seen, carrying the largest episode_count of them all.
export const rankCredits = (cast = [], crew = []) => {
    const byKey = new Map();
    [...cast, ...crew].filter(credit => !hidden(credit)).forEach(credit => {
        const key = mediaKey(credit);
        const entry = byKey.get(key) || { credit, episodes: 0, owner: false };
        entry.episodes = Math.max(entry.episodes, credit.episode_count || 0);
        entry.owner = entry.owner || OWNER_JOBS.includes(credit.job);
        byKey.set(key, entry);
    });

    return [...byKey.values()]
        .map(entry => ({ ...entry, score: score(entry) }))
        .sort((a, b) => b.score - a.score || popularity(b.credit) - popularity(a.credit))
        .map(({ credit, episodes }) => (episodes ? { ...credit, episode_count: episodes } : credit));
};
