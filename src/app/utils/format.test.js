import { isoDate, longDate, money } from "./format";

describe('isoDate', () => {
    it('formats the local calendar date', () => {
        expect(isoDate(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
        expect(isoDate(new Date(2026, 11, 31, 0, 5))).toBe('2026-12-31');
    });
});

describe('missing values', () => {
    it('use a hyphen placeholder', () => {
        expect(money(0)).toBe('-');
        expect(longDate(null)).toBe('-');
    });
});
