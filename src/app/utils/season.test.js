import { hemisphere, seasonFor, SEASONS, SEASON_META } from "./season";

// Months are zero-based in the Date constructor: new Date(2026, 0, 15) is 15 January.
const on = (month, day) => new Date(2026, month, day, 12);

describe('hemisphere', () => {
    it('treats Europe/London as northern', () => {
        expect(hemisphere('Europe/London')).toBe('north');
    });

    it('treats southern zones as southern', () => {
        expect(hemisphere('Africa/Lusaka')).toBe('south');
        expect(hemisphere('Australia/Sydney')).toBe('south');
        expect(hemisphere('Pacific/Auckland')).toBe('south');
        expect(hemisphere('America/Sao_Paulo')).toBe('south');
    });

    it('treats every America/Argentina zone as southern', () => {
        expect(hemisphere('America/Argentina/Buenos_Aires')).toBe('south');
        expect(hemisphere('America/Argentina/Ushuaia')).toBe('south');
    });

    it('falls back to northern for unknown or missing zones', () => {
        expect(hemisphere('Mars/Olympus_Mons')).toBe('north');
        expect(hemisphere('UTC')).toBe('north');
        expect(hemisphere(null)).toBe('north');
    });

    it('uses the local time zone by default', () => {
        expect(['north', 'south']).toContain(hemisphere());
    });
});

describe('seasonFor', () => {
    it('is winter in London in January', () => {
        expect(seasonFor(on(0, 15), hemisphere('Europe/London'))).toBe('winter');
    });

    it('is summer in Lusaka in December', () => {
        expect(seasonFor(on(11, 17), hemisphere('Africa/Lusaka'))).toBe('summer');
    });

    it('is winter in Sydney in July', () => {
        expect(seasonFor(on(6, 10), hemisphere('Australia/Sydney'))).toBe('winter');
    });

    it('maps every month in the north', () => {
        const expected = [
            'winter', 'winter', 'spring', 'spring', 'spring', 'summer',
            'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter',
        ];
        expected.forEach((season, month) => expect(seasonFor(on(month, 15), 'north')).toBe(season));
    });

    it('shifts the south by two seasons', () => {
        expect(seasonFor(on(0, 15), 'south')).toBe('summer');
        expect(seasonFor(on(3, 15), 'south')).toBe('autumn');
        expect(seasonFor(on(6, 15), 'south')).toBe('winter');
        expect(seasonFor(on(9, 15), 'south')).toBe('spring');
    });

    it('changes season between 28 February and 1 March', () => {
        expect(seasonFor(on(1, 28), 'north')).toBe('winter');
        expect(seasonFor(on(2, 1), 'north')).toBe('spring');
        expect(seasonFor(on(1, 28), 'south')).toBe('summer');
        expect(seasonFor(on(2, 1), 'south')).toBe('autumn');
    });

    it('changes season between 30 November and 1 December', () => {
        expect(seasonFor(on(10, 30), 'north')).toBe('autumn');
        expect(seasonFor(on(11, 1), 'north')).toBe('winter');
        expect(seasonFor(on(10, 30), 'south')).toBe('spring');
        expect(seasonFor(on(11, 1), 'south')).toBe('summer');
    });

    it('works with its defaults', () => {
        expect(SEASONS).toContain(seasonFor());
    });
});

describe('SEASON_META', () => {
    it('has a label and an icon for every season', () => {
        SEASONS.forEach((season) => {
            expect(SEASON_META[season].label).toEqual(expect.any(String));
            expect(SEASON_META[season].icon).toBeTruthy();
        });
    });
});
