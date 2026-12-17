import {
    Box, Button, Chip, FormControl, InputLabel, MenuItem, Select, Stack, ToggleButton, ToggleButtonGroup, Typography,
} from "@mui/material";
import TuneIcon from "@mui/icons-material/Tune";
import MovieFilterIcon from "@mui/icons-material/MovieFilter";
import MovieIcon from "@mui/icons-material/MovieOutlined";
import LiveTvIcon from "@mui/icons-material/LiveTvOutlined";
import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import agents from "../../api/movie_agent";
import { isoDate, region } from "../../utils/format";
import { useAsync, useDocumentTitle, usePaginated } from "../../hooks/useAsync";
import MovieGrid from "../components/MovieGrid";
import { EmptyState, ErrorState } from "../components/StateViews";

// Movies and TV use different field names in TMDB's discover API.
const TYPES = {
    movie: {
        label: 'Movies',
        icon: MovieIcon,
        one: 'movie',
        many: 'movies',
        fetch: agents.Movies.discover,
        genres: agents.Movies.genres,
        yearParam: 'primary_release_year',
        dateField: 'primary_release_date',
        minVotes: 300,
        sorts: [
            { value: 'popularity.desc', label: 'Most popular' },
            { value: 'vote_average.desc', label: 'Highest rated' },
            { value: 'primary_release_date.desc', label: 'Newest releases' },
            { value: 'revenue.desc', label: 'Box office' },
            { value: 'original_title.asc', label: 'Title (A–Z)' },
        ],
    },
    tv: {
        label: 'TV Series',
        icon: LiveTvIcon,
        one: 'series',
        many: 'series',
        fetch: agents.Tv.discover,
        genres: agents.Tv.genres,
        yearParam: 'first_air_date_year',
        dateField: 'first_air_date',
        minVotes: 200,
        sorts: [
            { value: 'popularity.desc', label: 'Most popular' },
            { value: 'vote_average.desc', label: 'Highest rated' },
            { value: 'first_air_date.desc', label: 'Newest' },
            { value: 'name.asc', label: 'Title (A–Z)' },
        ],
    },
};
const DEFAULTS = { type: 'movie', sort: 'popularity.desc' };

const RATINGS = [0, 5, 6, 7, 8];

// Where the movie can be watched, using TMDB's watch-provider data for the viewer's region.
const AVAILABILITY = [
    { value: '', label: 'Anywhere' },
    { value: 'free', label: 'Free to watch', types: 'free|ads' },
    { value: 'stream', label: 'On subscription', types: 'flatrate' },
    { value: 'rent', label: 'Rent or buy', types: 'rent|buy' },
];
const THIS_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: THIS_YEAR + 2 - 1950 }, (_, i) => THIS_YEAR + 1 - i);

export default function Discover() {
    const [params, setParams] = useSearchParams();
    const type = params.get('type') === 'tv' ? 'tv' : 'movie';
    const config = TYPES[type];
    const genres = useMemo(() => (params.get('genres') || '').split(',').filter(Boolean), [params]);
    // A sort that only exists for the other type (e.g. Box office on TV) falls back to the default.
    const sort = config.sorts.some(s => s.value === params.get('sort')) ? params.get('sort') : DEFAULTS.sort;
    const yearFilter = params.get('year') || '';
    const minRating = Number(params.get('rating') || 0);
    const availability = AVAILABILITY.find(a => a.value === params.get('watch')) || AVAILABILITY[0];
    const genreList = useAsync(() => config.genres(), [type]);
    useDocumentTitle('Discover');

    const update = (changes) => {
        const next = new URLSearchParams(params);
        Object.entries(changes).forEach(([key, value]) => {
            if (value === '' || value === null || value === 0 || value === DEFAULTS[key]) next.delete(key);
            else next.set(key, value);
        });
        setParams(next, { replace: true });
    };

    // Genre ids differ between movies and TV, so switching type clears them.
    const changeType = (value) => {
        if (!value || value === type) return;
        const keepSort = TYPES[value].sorts.some(s => s.value === sort);
        update({ type: value, genres: '', sort: keepSort ? sort : '' });
    };

    const resetFilters = () => setParams(type === 'tv' ? { type } : {}, { replace: true });

    const toggleGenre = (id) => {
        const key = String(id);
        const next = genres.includes(key) ? genres.filter(g => g !== key) : [...genres, key];
        update({ genres: next.join(',') });
    };

    const filterKey = `${type}|${genres.join(',')}|${sort}|${yearFilter}|${minRating}|${availability.value}`;
    const { items, loading, error, loadMore, retry, hasMore, totalResults } = usePaginated(
        (page) => config.fetch({
            page,
            sort_by: sort,
            with_genres: genres.join(',') || undefined,
            [config.yearParam]: yearFilter || undefined,
            'vote_average.gte': minRating || undefined,
            with_watch_monetization_types: availability.types,
            watch_region: availability.types ? region() : undefined,
            // Avoid obscure titles with a handful of votes dominating "highest rated".
            'vote_count.gte': sort === 'vote_average.desc' ? config.minVotes : minRating ? 50 : undefined,
            // Don't show unreleased titles when sorting by newest.
            [`${config.dateField}.lte`]: sort === `${config.dateField}.desc` ? isoDate() : undefined,
        }),
        [filterKey],
    );

    const hasFilters = genres.length > 0 || yearFilter || minRating || availability.value || sort !== DEFAULTS.sort;

    return (
        <>
            <Stack direction="row" alignItems="center" spacing={1} sx={{ my: 3 }}>
                <TuneIcon color="primary" />
                <Typography variant="h4" component="h1">Discover</Typography>
            </Stack>

            <Box sx={{ p: { xs: 2, md: 3 }, mb: 3, borderRadius: 3, bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' }}>
                <ToggleButtonGroup
                    exclusive
                    size="small"
                    color="primary"
                    value={type}
                    onChange={(_e, value) => changeType(value)}
                    aria-label="Show movies or TV series"
                    sx={{ mb: 2 }}
                >
                    {Object.entries(TYPES).map(([value, t]) => (
                        <ToggleButton key={value} value={value} sx={{ px: 2, gap: 1 }}>
                            <t.icon fontSize="small" />
                            {t.label}
                        </ToggleButton>
                    ))}
                </ToggleButtonGroup>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }}>
                    <FormControl size="small" sx={{ minWidth: 200 }}>
                        <InputLabel id="sort-label">Sort by</InputLabel>
                        <Select labelId="sort-label" label="Sort by" value={sort} onChange={e => update({ sort: e.target.value })}>
                            {config.sorts.map(s => <MenuItem key={s.value} value={s.value}>{s.label}</MenuItem>)}
                        </Select>
                    </FormControl>
                    <FormControl size="small" sx={{ minWidth: 140 }}>
                        <InputLabel id="year-label" shrink>Year</InputLabel>
                        <Select
                            labelId="year-label"
                            label="Year"
                            notched
                            displayEmpty
                            value={yearFilter}
                            onChange={e => update({ year: e.target.value })}
                            MenuProps={{ PaperProps: { sx: { maxHeight: 320 } } }}
                        >
                            <MenuItem value="">Any year</MenuItem>
                            {YEARS.map(y => <MenuItem key={y} value={String(y)}>{y}</MenuItem>)}
                        </Select>
                    </FormControl>
                    <FormControl size="small" sx={{ minWidth: 160 }}>
                        <InputLabel id="rating-label">Minimum rating</InputLabel>
                        <Select labelId="rating-label" label="Minimum rating" value={minRating} onChange={e => update({ rating: e.target.value })}>
                            {RATINGS.map(r => <MenuItem key={r} value={r}>{r ? `${r}+ ★` : 'Any rating'}</MenuItem>)}
                        </Select>
                    </FormControl>
                    <FormControl size="small" sx={{ minWidth: 170 }}>
                        <InputLabel id="watch-label" shrink>Where to watch</InputLabel>
                        <Select
                            labelId="watch-label"
                            label="Where to watch"
                            notched
                            displayEmpty
                            value={availability.value}
                            onChange={e => update({ watch: e.target.value })}
                        >
                            {AVAILABILITY.map(a => <MenuItem key={a.value} value={a.value}>{a.label}</MenuItem>)}
                        </Select>
                    </FormControl>
                    <Box sx={{ flexGrow: 1 }} />
                    {hasFilters && (
                        <Button color="inherit" onClick={resetFilters}>Reset filters</Button>
                    )}
                </Stack>
                <Stack direction="row" flexWrap="wrap" useFlexGap spacing={1}>
                    {/* Hidden while loading so the previous type's genres can't be picked. */}
                    {(genreList.loading ? [] : genreList.data || []).map(g => {
                        const selected = genres.includes(String(g.id));
                        return (
                            <Chip
                                key={g.id}
                                label={g.name}
                                clickable
                                color={selected ? 'primary' : 'default'}
                                variant={selected ? 'filled' : 'outlined'}
                                onClick={() => toggleGenre(g.id)}
                            />
                        );
                    })}
                </Stack>
            </Box>

            {!loading && !error && (
                <Typography color="text.secondary" sx={{ mb: 2 }}>
                    {totalResults.toLocaleString()} {totalResults === 1 ? config.one : config.many} found
                </Typography>
            )}

            {error && items.length === 0 ? <ErrorState error={error} onRetry={retry} />
                : !loading && items.length === 0 ? (
                    <EmptyState
                        icon={MovieFilterIcon}
                        title={`No ${config.many} match these filters`}
                        action={<Button variant="contained" onClick={resetFilters}>Reset filters</Button>}
                    />
                ) : <MovieGrid items={items} loading={loading} hasMore={hasMore && !error} onLoadMore={loadMore} />}
        </>
    );
}
