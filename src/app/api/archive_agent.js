import axios from "axios";

// Looks up a full, legally streamable copy of a film in the Internet Archive's
// "Feature Films" collection. That collection also holds unlicensed uploads, so a
// result is only accepted when it carries a Creative Commons / public domain
// license, has the right year and a matching title. Everything here is optional:
// failures resolve to null and are never thrown.
const request = axios.create({
    baseURL: 'https://archive.org',
    timeout: 10000,
});

const LICENSE = /^https?:\/\/(www\.)?creativecommons\.org\/(publicdomain|licenses)\//i;
const IDENTIFIER = /^[\w.-]+$/;

// TMDB id -> Promise<film | null>
const cache = new Map();

const first = (value) => (Array.isArray(value) ? value[0] : value);

const normalize = (text) => String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/^the /, '');

// Strips characters that would break out of a quoted Lucene phrase.
const quote = (text) => String(text || '').replace(/["\\]/g, ' ').replace(/\s+/g, ' ').trim();

const buildQuery = (titles) => {
    const clauses = titles.map(t => `title:("${t}")`).join(' OR ');
    return `(${clauses}) AND mediatype:movies AND collection:feature_films`;
};

const titleMatches = (docTitle, wanted) => {
    const title = normalize(docTitle);
    return wanted.some(w => title === w || title.startsWith(`${w} `));
};

const accept = (doc, releaseYear, wanted) => {
    const identifier = first(doc.identifier);
    const licenseUrl = first(doc.licenseurl);
    const docYear = parseInt(first(doc.year), 10);
    return Boolean(identifier && IDENTIFIER.test(identifier))
        && Boolean(licenseUrl && LICENSE.test(licenseUrl))
        && Number.isFinite(docYear) && Math.abs(docYear - releaseYear) <= 1
        && titleMatches(first(doc.title), wanted);
};

const search = async ({ title, originalTitle, year }) => {
    const releaseYear = parseInt(year, 10);
    if (!Number.isFinite(releaseYear)) return null;

    const titles = [...new Set([quote(title), quote(originalTitle)].filter(Boolean))];
    const wanted = [...new Set([title, originalTitle].map(normalize).filter(Boolean))];
    if (!titles.length || !wanted.length) return null;

    const params = new URLSearchParams();
    params.append('q', buildQuery(titles));
    ['identifier', 'title', 'year', 'licenseurl', 'downloads'].forEach(f => params.append('fl[]', f));
    params.append('sort[]', 'downloads desc');
    params.append('rows', '10');
    params.append('output', 'json');

    const { data } = await request.get(`/advancedsearch.php?${params.toString()}`);
    const doc = (data?.response?.docs || []).find(d => accept(d, releaseYear, wanted));
    if (!doc) return null;
    return {
        identifier: first(doc.identifier),
        title: first(doc.title) || title,
        year: parseInt(first(doc.year), 10),
        licenseUrl: first(doc.licenseurl),
    };
};

// Resolves to { identifier, title, year, licenseUrl } or null. Never rejects.
export function findFreeFilm({ id, title, originalTitle, year }) {
    if (!parseInt(year, 10)) return Promise.resolve(null);
    if (id != null && cache.has(id)) return cache.get(id);

    const promise = search({ title, originalTitle, year }).catch(() => {
        // A network or parsing failure: forget it so a later visit can try again.
        if (id != null) cache.delete(id);
        return null;
    });
    if (id != null) cache.set(id, promise);
    return promise;
}
