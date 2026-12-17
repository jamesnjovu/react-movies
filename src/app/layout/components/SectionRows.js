import { Box, Chip, Stack } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import agents, { SECTIONS } from "../../api/movie_agent";
import { freeClassics } from "../../api/archive";
import { region } from "../../utils/format";
import { useAsync } from "../../hooks/useAsync";
import MovieRow from "./MovieRow";

// Rows shared by the home page and the Movies / TV Series / Anime hubs.

// One category of a section, e.g. <CategoryRow section="series" category="top_rated" />.
export function CategoryRow({ section, category, variant = 'poster', titleOverride }) {
    const { path, categories } = SECTIONS[section];
    const { data, loading, error } = useAsync(() => categories[category].fetch(), [section, category]);
    if (error) return null;
    return (
        <MovieRow
            title={titleOverride || categories[category].title}
            items={data?.results}
            loading={loading}
            seeAllTo={`${path}/${category}`}
            variant={variant}
        />
    );
}

export function FreeClassicsRow({ variant = 'poster' }) {
    const { data, loading, error } = useAsync(() => freeClassics(), []);
    if (error || (!loading && !data?.length)) return null;
    return <MovieRow title="Free Classics · Watch Full Movies" items={data} loading={loading} variant={variant} />;
}

export function FreeToStreamRow({ variant = 'backdrop' }) {
    const { data, loading, error } = useAsync(() => agents.Movies.discover({
        sort_by: 'popularity.desc',
        watch_region: region(),
        with_watch_monetization_types: 'free|ads',
    }), []);
    if (error) return null;
    return (
        <MovieRow
            title="Free to Stream"
            items={data?.results}
            loading={loading}
            seeAllTo="/discover?watch=free"
            variant={variant}
        />
    );
}

// Genre shortcuts into Discover for movies (type="movie") or TV (type="tv").
export function GenreChips({ type = 'movie' }) {
    const { data } = useAsync(() => (type === 'tv' ? agents.Tv.genres() : agents.Movies.genres()), [type]);
    if (!data) return null;
    const base = type === 'tv' ? '/discover?type=tv&genres=' : '/discover?genres=';
    return (
        <Box
            sx={{
                position: 'relative',
                maskImage: 'linear-gradient(90deg, #000 0%, #000 92%, transparent 100%)',
                WebkitMaskImage: 'linear-gradient(90deg, #000 0%, #000 92%, transparent 100%)',
            }}
        >
            <Stack
                direction="row"
                spacing={1}
                sx={{
                    overflowX: 'auto',
                    py: 1.5,
                    pr: 6,
                    scrollbarWidth: 'none',
                    '&::-webkit-scrollbar': { display: 'none' },
                }}
            >
                {data.map(genre => (
                    <Chip
                        key={genre.id}
                        label={genre.name}
                        component={RouterLink}
                        to={`${base}${genre.id}`}
                        clickable
                        sx={{
                            flexShrink: 0,
                            px: 0.75,
                            height: 36,
                            fontSize: '0.84rem',
                            fontWeight: 600,
                            color: 'rgba(255,255,255,0.85)',
                            bgcolor: 'rgba(255,255,255,0.06)',
                            border: '1px solid rgba(255,255,255,0.1)',
                            transition: 'background-color .2s ease, border-color .2s ease, color .2s ease, transform .18s ease',
                            '&:hover': {
                                bgcolor: 'rgba(255,255,255,0.16)',
                                borderColor: 'rgba(255,255,255,0.32)',
                                color: '#ffffff',
                                transform: 'translateY(-1px)',
                            },
                        }}
                    />
                ))}
            </Stack>
        </Box>
    );
}
