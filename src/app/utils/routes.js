const HERO_PATHS = ['/', '/movies', '/series', '/anime'];
const HERO_PREFIXES = ['/movie/', '/tv/'];

// Pages with a full-bleed hero that sits underneath the transparent header.
export const isHeroPage = (pathname = '') => {
    const path = pathname.replace(/\/+$/, '') || '/';
    return HERO_PATHS.includes(path) || HERO_PREFIXES.some(prefix => path.startsWith(prefix));
};
