import MovieStore from "./movieStore";

beforeEach(() => localStorage.clear());

describe('MovieStore', () => {
    it('treats entries saved before TV support as movies', () => {
        localStorage.setItem('cinescope:favorites', JSON.stringify([{ id: 1399, title: 'Old favorite' }]));
        localStorage.setItem('cinescope:watchlist', JSON.stringify([{ id: 550, title: 'Fight Club' }]));
        const store = new MovieStore();
        expect(store.favorites[0].media_type).toBe('movie');
        expect(store.watchlist[0].media_type).toBe('movie');
        expect(store.isFavorite({ id: 1399, media_type: 'movie' })).toBe(true);
        expect(store.isFavorite({ id: 1399, media_type: 'tv' })).toBe(false);
    });

    it('keeps a movie and a show with the same id apart', () => {
        const store = new MovieStore();
        const show = { id: 1399, media_type: 'tv', title: 'Game of Thrones', release_date: '2011-04-17' };
        const movie = { id: 1399, title: 'A movie' };
        store.toggleWatchlist(show);
        store.toggleWatchlist(movie);
        expect(store.watchlist).toHaveLength(2);
        expect(store.isInWatchlist(show)).toBe(true);

        store.toggleWatchlist(show);
        expect(store.watchlist.map(m => m.media_type)).toEqual(['movie']);
        expect(JSON.parse(localStorage.getItem('cinescope:watchlist'))).toHaveLength(1);
    });

    it('moves a re-opened item to the front of recently viewed without duplicating it', () => {
        const store = new MovieStore();
        store.addRecent({ id: 1, media_type: 'tv', title: 'Show' });
        store.addRecent({ id: 1, title: 'Movie' });
        store.addRecent({ id: 1, media_type: 'tv', title: 'Show' });
        expect(store.recent.map(m => `${m.media_type}:${m.id}`)).toEqual(['tv:1', 'movie:1']);
    });

    it('remembers the last watched episode per show in localStorage', () => {
        const store = new MovieStore();
        expect(store.getLastWatchedEpisode(1100)).toBeNull();
        store.setLastWatchedEpisode(1100, 2, 3, 'Sweet Taste of Liberty');
        expect(store.getLastWatchedEpisode(1100)).toEqual({ season: 2, episode: 3, name: 'Sweet Taste of Liberty' });

        const reloaded = new MovieStore();
        expect(reloaded.getLastWatchedEpisode(1100)).toEqual({ season: 2, episode: 3, name: 'Sweet Taste of Liberty' });
    });
});
