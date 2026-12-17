import { rankCredits } from "./credits";

const show = (id, popularity, extra = {}) => ({ id, media_type: 'tv', title: `Show ${id}`, popularity, ...extra });
const movie = (id, popularity, extra = {}) => ({ id, media_type: 'movie', title: `Movie ${id}`, popularity, ...extra });
const ids = (credits) => credits.map(credit => `${credit.media_type}:${credit.id}`);

describe('rankCredits', () => {
    it('ranks a long lead role in a less popular show above a guest spot in a huge one', () => {
        const guestSpot = show(456, 300, { character: 'Himself (voice)', episode_count: 1 });
        const lead = show(1396, 120, { character: 'Walter White', episode_count: 62 });
        expect(ids(rankCredits([guestSpot, lead]))).toEqual(['tv:1396', 'tv:456']);
    });

    it('treats a missing episode count as a single episode', () => {
        const unknown = show(1, 100);
        const regular = show(2, 15, { episode_count: 10 });
        expect(ids(rankCredits([unknown, regular]))).toEqual(['tv:2', 'tv:1']);
    });

    it('keeps full weight for a show the person created or executive-produced', () => {
        const created = show(1, 100, { job: 'Creator' });
        const produced = show(2, 90, { job: 'Executive Producer', episode_count: 1 });
        const regular = show(3, 80, { character: 'Lead', episode_count: 40 });
        const director = show(4, 200, { job: 'Director', episode_count: 1 });
        expect(ids(rankCredits([regular], [director, created, produced])))
            .toEqual(['tv:1', 'tv:2', 'tv:3', 'tv:4']);
    });

    it('ranks movies by popularity alone', () => {
        const credits = rankCredits([movie(1, 10), movie(2, 50), movie(3, 30)]);
        expect(ids(credits)).toEqual(['movie:2', 'movie:3', 'movie:1']);
    });

    it('lets a movie outrank a show only scored down by its episode count', () => {
        const guestSpot = show(1, 300, { episode_count: 1 });
        expect(ids(rankCredits([guestSpot, movie(2, 40)]))).toEqual(['movie:2', 'tv:1']);
    });

    it('breaks score ties by popularity', () => {
        // Half weight on log1p(15) equals log1p(3) exactly, so the show and movie 2 tie on score.
        const fewEpisodes = show(1, 15, { episode_count: 5 });
        const fullWeight = movie(2, 3);
        const samePopularity = movie(3, 3);
        expect(ids(rankCredits([fewEpisodes, fullWeight, samePopularity]))).toEqual(['tv:1', 'movie:2', 'movie:3']);
    });

    it('merges cast and crew credits for one title, keeping the largest episode count', () => {
        const cast = [show(1396, 120, { character: 'Walter White', episode_count: 62, poster_path: '/bb.jpg' })];
        const crew = [
            show(1396, 120, { job: 'Director', episode_count: 3 }),
            show(1396, 120, { job: 'Producer', episode_count: 75 }),
        ];
        const credits = rankCredits(cast, crew);
        expect(credits).toHaveLength(1);
        expect(credits[0]).toEqual(expect.objectContaining({
            id: 1396,
            media_type: 'tv',
            title: 'Show 1396',
            character: 'Walter White',
            poster_path: '/bb.jpg',
            episode_count: 75,
        }));
    });

    it('merges a crew-only creator credit into the cast credit for the same show', () => {
        const cameo = show(1, 100, { character: 'Cameo', episode_count: 1 });
        const creator = show(1, 100, { job: 'Creator' });
        const other = show(2, 90, { character: 'Lead', episode_count: 20 });
        expect(ids(rankCredits([cameo, other], [creator]))).toEqual(['tv:1', 'tv:2']);
    });

    it('keeps a movie and a show with the same id apart', () => {
        expect(rankCredits([movie(7, 10), show(7, 10, { episode_count: 10 })])).toHaveLength(2);
    });

    it('drops talk and news shows', () => {
        const talk = show(1, 500, { genre_ids: [10767], episode_count: 30 });
        const news = show(2, 400, { genre_ids: [35, 10763], episode_count: 30 });
        const drama = show(3, 50, { genre_ids: [18], episode_count: 30 });
        const genreMovie = movie(4, 20, { genre_ids: [10767] });
        expect(ids(rankCredits([talk, news, drama, genreMovie], [show(1, 500, { genre_ids: [10767], job: 'Creator' })])))
            .toEqual(['tv:3', 'movie:4']);
    });

    it('returns the normalized items without stripping fields', () => {
        const item = movie(1, 10, { poster_path: '/p.jpg', release_date: '2000-01-01', vote_average: 7.5 });
        expect(rankCredits([item])).toEqual([item]);
    });

    it('handles missing lists', () => {
        expect(rankCredits()).toEqual([]);
        expect(rankCredits([movie(1, 5)])).toHaveLength(1);
    });
});
