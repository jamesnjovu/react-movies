import { isHeroPage } from "./routes";

describe('isHeroPage', () => {
    it('is true for the home page and the section hubs', () => {
        ['/', '/movies', '/series', '/anime', '/movies/'].forEach(path => expect(isHeroPage(path)).toBe(true));
    });

    it('is true for movie and TV details', () => {
        expect(isHeroPage('/movie/550')).toBe(true);
        expect(isHeroPage('/tv/1399')).toBe(true);
    });

    it('is false for category lists and other pages', () => {
        ['/movies/popular', '/series/top_rated', '/anime/series', '/discover', '/search', '/library', '/person/1']
            .forEach(path => expect(isHeroPage(path)).toBe(false));
    });
});
