import { Chip, Stack } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import agents, { SECTIONS } from "../../api/movie_agent";
import { freeClassics } from "../../api/archive";
import { region } from "../../utils/format";
import { useAsync } from "../../hooks/useAsync";
import MovieRow from "./MovieRow";

// Rows shared by the home page and the Movies / TV Series / Anime hubs.

// One category of a section, e.g. <CategoryRow section="series" category="top_rated" />.
export function CategoryRow({ section, category }) {
    const { path, categories } = SECTIONS[section];
    const { data, loading, error } = useAsync(() => categories[category].fetch(), [section, category]);
    if (error) return null;
    return (
        <MovieRow
            title={categories[category].title}
            items={data?.results}
            loading={loading}
            seeAllTo={`${path}/${category}`}
        />
    );
}

export function FreeClassicsRow() {
    const { data, loading, error } = useAsync(() => freeClassics(), []);
    if (error || (!loading && !data?.length)) return null;
    return <MovieRow title="Free Classics · Watch the full movie" items={data} loading={loading} />;
}

export function FreeToStreamRow() {
    const { data, loading, error } = useAsync(() => agents.Movies.discover({
        sort_by: 'popularity.desc',
        watch_region: region(),
        with_watch_monetization_types: 'free|ads',
    }), []);
    if (error) return null;
    return <MovieRow title="Free to Stream" items={data?.results} loading={loading} seeAllTo="/discover?watch=free" />;
}

// Genre shortcuts into Discover for movies (type="movie") or TV (type="tv").
export function GenreChips({ type = 'movie' }) {
    const { data } = useAsync(() => (type === 'tv' ? agents.Tv.genres() : agents.Movies.genres()), [type]);
    if (!data) return null;
    const base = type === 'tv' ? '/discover?type=tv&genres=' : '/discover?genres=';
    return (
        <Stack direction="row" spacing={1} sx={{ overflowX: 'auto', py: 1, scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' } }}>
            {data.map(genre => (
                <Chip
                    key={genre.id}
                    label={genre.name}
                    component={RouterLink}
                    to={`${base}${genre.id}`}
                    clickable
                    variant="outlined"
                />
            ))}
        </Stack>
    );
}
