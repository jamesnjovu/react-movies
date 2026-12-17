import {
    defaultSeason, mediaKey, mediaPath, mediaType, mergePages, normalize, orderSeasons, sameItem, tvYearRange,
} from "./media";

describe('normalize', () => {
    it('leaves movie fields alone and marks the type', () => {
        const movie = normalize({ id: 1, title: 'Alien', release_date: '1979-05-25' }, 'movie');
        expect(movie).toEqual({ id: 1, title: 'Alien', release_date: '1979-05-25', media_type: 'movie' });
    });

    it('maps TV name and first air date onto title and release date', () => {
        const show = normalize({ id: 1399, name: 'Game of Thrones', first_air_date: '2011-04-17' }, 'tv');
        expect(show.title).toBe('Game of Thrones');
        expect(show.release_date).toBe('2011-04-17');
        expect(show.media_type).toBe('tv');
        expect(show.name).toBe('Game of Thrones');
    });

    it("keeps the item's own media_type when no type is given", () => {
        expect(normalize({ id: 1, name: 'Show', media_type: 'tv' }).media_type).toBe('tv');
        expect(normalize({ id: 2, name: 'Someone', media_type: 'person' }).media_type).toBe('person');
    });

    it('lets an explicit type win over the item', () => {
        expect(normalize({ id: 1, media_type: 'movie' }, 'tv').media_type).toBe('tv');
    });

    it('defaults to movie', () => {
        expect(normalize({ id: 1, title: 'Untyped' }).media_type).toBe('movie');
    });

    it('prefers title over name and release_date over first_air_date', () => {
        const item = normalize({ id: 1, title: 'T', name: 'N', release_date: '2000-01-01', first_air_date: '1999-01-01' });
        expect(item.title).toBe('T');
        expect(item.release_date).toBe('2000-01-01');
    });
});

describe('mediaType, mediaPath and mediaKey', () => {
    it('defaults to movie for items without a type', () => {
        expect(mediaType({ id: 5 })).toBe('movie');
        expect(mediaType(null)).toBe('movie');
        expect(mediaPath({ id: 5 })).toBe('/movie/5');
        expect(mediaKey({ id: 5 })).toBe('movie:5');
    });

    it('uses the tv route and key for shows', () => {
        const show = { id: 1399, media_type: 'tv' };
        expect(mediaType(show)).toBe('tv');
        expect(mediaPath(show)).toBe('/tv/1399');
        expect(mediaKey(show)).toBe('tv:1399');
    });
});

describe('sameItem', () => {
    it('tells a movie and a show with the same id apart', () => {
        expect(sameItem({ id: 1399, media_type: 'movie' }, { id: 1399, media_type: 'tv' })).toBe(false);
    });

    it('treats an untyped (legacy) entry as the movie with that id', () => {
        expect(sameItem({ id: 550 }, { id: 550, media_type: 'movie' })).toBe(true);
    });

    it('matches the same show and rejects different ids or missing items', () => {
        expect(sameItem({ id: 1, media_type: 'tv' }, { id: 1, media_type: 'tv' })).toBe(true);
        expect(sameItem({ id: 1, media_type: 'tv' }, { id: 2, media_type: 'tv' })).toBe(false);
        expect(sameItem(null, { id: 1 })).toBe(false);
    });
});

describe('mergePages', () => {
    it('merges results by popularity and combines the totals', () => {
        const movies = { page: 2, results: [{ id: 1, popularity: 10 }, { id: 2, popularity: 50 }], total_pages: 3, total_results: 55 };
        const shows = { page: 2, results: [{ id: 1, popularity: 30, media_type: 'tv' }], total_pages: 7, total_results: 130 };
        const merged = mergePages([movies, shows]);
        expect(merged.page).toBe(2);
        expect(merged.results.map(r => r.popularity)).toEqual([50, 30, 10]);
        expect(merged.total_pages).toBe(7);
        expect(merged.total_results).toBe(185);
    });

    it('handles empty pages', () => {
        expect(mergePages([{ page: 1, results: [], total_pages: 0, total_results: 0 }, { page: 1 }]))
            .toEqual({ page: 1, results: [], total_pages: 0, total_results: 0 });
    });
});

describe('tvYearRange', () => {
    it('shows a closed range for ended or canceled shows', () => {
        expect(tvYearRange({ first_air_date: '2008-01-20', last_air_date: '2013-09-29', status: 'Ended' })).toBe('2008–2013');
        expect(tvYearRange({ first_air_date: '2016-05-01', last_air_date: '2018-02-01', status: 'Canceled' })).toBe('2016–2018');
    });

    it('shows an open range for running shows', () => {
        expect(tvYearRange({ first_air_date: '2019-11-12', last_air_date: '2026-03-01', status: 'Returning Series' })).toBe('2019–present');
    });

    it('shows a single year when the show started and ended in the same year', () => {
        expect(tvYearRange({ first_air_date: '2015-02-01', last_air_date: '2015-06-01', status: 'Ended' })).toBe('2015');
    });

    it('is empty without a first air date', () => {
        expect(tvYearRange({ status: 'In Production' })).toBe('');
    });
});

describe('seasons', () => {
    const seasons = [
        { season_number: 0, name: 'Specials' },
        { season_number: 2, name: 'Season 2' },
        { season_number: 1, name: 'Season 1' },
    ];

    it('orders regular seasons and puts specials last', () => {
        expect(orderSeasons(seasons).map(s => s.season_number)).toEqual([1, 2, 0]);
    });

    it('opens the season of the latest aired episode', () => {
        expect(defaultSeason({ seasons, last_episode_to_air: { season_number: 2 } })).toBe(2);
    });

    it('falls back to the first regular season', () => {
        expect(defaultSeason({ seasons })).toBe(1);
        expect(defaultSeason({ seasons, last_episode_to_air: { season_number: 9 } })).toBe(1);
        expect(defaultSeason({ seasons: [] })).toBe(null);
    });
});
