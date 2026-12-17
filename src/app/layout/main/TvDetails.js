import {
    Alert, Box, Button, Chip, Divider, Grid, IconButton, Link, Skeleton, Stack, Tab, Tabs, Tooltip, Typography,
} from "@mui/material";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import ShareIcon from "@mui/icons-material/IosShare";
import TvIcon from "@mui/icons-material/TvOutlined";
import EventIcon from "@mui/icons-material/EventOutlined";
import { observer } from "mobx-react-lite";
import { useEffect, useMemo, useState } from "react";
import { Link as RouterLink, useParams } from "react-router-dom";
import agents, { imageUrl } from "../../api/movie_agent";
import { useAsync, useDocumentTitle } from "../../hooks/useAsync";
import { useStore } from "../../store/store";
import { languageName, longDate, pickTrailer, region, runtime, year } from "../../utils/format";
import { defaultSeason, orderSeasons, tvYearRange } from "../../utils/media";
import { PosterPlaceholder } from "../components/MovieCard";
import MovieRow from "../components/MovieRow";
import RatingBadge from "../components/RatingBadge";
import TrailerDialog from "../components/TrailerDialog";
import {
    bestOffer, CastCard, DetailHero, DetailsError, DetailsSkeleton, Fact, FactsCard, localProviders, Providers, roundButton, sharePage,
} from "../components/DetailParts";
import { FavoriteButton, WatchlistButton } from "../components/LibraryButtons";

const contentRating = (show) => {
    const results = show.content_ratings?.results || [];
    const local = results.find(r => r.iso_3166_1 === region() && r.rating)
        || results.find(r => r.iso_3166_1 === 'US' && r.rating);
    return local?.rating || '';
};

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

function EpisodeSkeleton() {
    return (
        <Stack direction="row" spacing={2}>
            <Skeleton variant="rounded" sx={{ width: { xs: 120, sm: 220 }, height: 'auto', aspectRatio: '16 / 9', flexShrink: 0 }} />
            <Box sx={{ flexGrow: 1 }}>
                <Skeleton width="50%" />
                <Skeleton width="30%" />
                <Skeleton />
                <Skeleton width="80%" />
            </Box>
        </Stack>
    );
}

function Episode({ episode }) {
    const still = imageUrl(episode.still_path, 'w300');
    const meta = [episode.air_date && longDate(episode.air_date), runtime(episode.runtime)].filter(Boolean);
    return (
        <Stack direction="row" spacing={2} component="li">
            <Box sx={{
                position: 'relative',
                width: { xs: 120, sm: 220 },
                aspectRatio: '16 / 9',
                flexShrink: 0,
                borderRadius: 2,
                overflow: 'hidden',
                alignSelf: 'flex-start',
            }}>
                {still ? (
                    <Box
                        component="img"
                        src={still}
                        alt=""
                        loading="lazy"
                        sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                ) : <PosterPlaceholder icon={TvIcon} />}
            </Box>
            <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                <Stack direction="row" spacing={1.5} alignItems="flex-start">
                    <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.3 }}>
                            E{episode.episode_number} · {episode.name}
                        </Typography>
                        {meta.length > 0 && (
                            <Typography variant="body2" color="text.secondary">{meta.join(' • ')}</Typography>
                        )}
                    </Box>
                    {episode.vote_count > 0 && <RatingBadge vote={episode.vote_average} size={36} />}
                </Stack>
                {episode.overview && (
                    <Typography
                        variant="body2"
                        sx={{
                            mt: 0.75,
                            lineHeight: 1.6,
                            display: '-webkit-box',
                            WebkitLineClamp: 3,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                        }}
                    >
                        {episode.overview}
                    </Typography>
                )}
            </Box>
        </Stack>
    );
}

// Season tabs with that season's episodes, fetched when the season is selected.
function SeasonEpisodes({ show }) {
    const seasons = useMemo(() => orderSeasons(show.seasons), [show]);
    const [selected, setSelected] = useState(() => defaultSeason(show));
    const { data, loading, error, retry } = useAsync(() => agents.Tv.season(show.id, selected), [show.id, selected]);
    const episodes = data?.episodes || [];

    return (
        <Box component="section" sx={{ my: { xs: 3, md: 5 } }}>
            <Typography variant="h5" component="h2" sx={{ mb: 1 }}>Seasons &amp; episodes</Typography>
            <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
                <Tabs
                    value={selected}
                    onChange={(_e, value) => setSelected(value)}
                    variant="scrollable"
                    scrollButtons="auto"
                    allowScrollButtonsMobile
                    aria-label="Seasons"
                >
                    {seasons.map(season => (
                        <Tab key={season.id ?? season.season_number} value={season.season_number} label={season.name} />
                    ))}
                </Tabs>
            </Box>
            {loading ? (
                <Stack spacing={2.5}>
                    {Array.from({ length: 3 }, (_, i) => <EpisodeSkeleton key={i} />)}
                </Stack>
            ) : error ? (
                <Alert
                    severity="error"
                    variant="outlined"
                    action={<Button color="inherit" size="small" onClick={retry}>Try again</Button>}
                >
                    Couldn't load the episodes for this season.
                </Alert>
            ) : episodes.length === 0 ? (
                <Typography color="text.secondary">No episodes have been announced for this season yet.</Typography>
            ) : (
                <Stack spacing={2.5} component="ol" sx={{ listStyle: 'none', p: 0, m: 0 }}>
                    {episodes.map(episode => <Episode key={episode.id} episode={episode} />)}
                </Stack>
            )}
        </Box>
    );
}

function TvDetails() {
    const { id } = useParams();
    const store = useStore();
    const { data: show, loading, error, retry } = useAsync(() => agents.Tv.details(id), [id]);
    const [trailerOpen, setTrailerOpen] = useState(false);
    const firstYear = show ? year(show.release_date) : '';
    useDocumentTitle(show ? (firstYear ? `${show.title} (${firstYear})` : show.title) : '');

    useEffect(() => {
        if (show) store.addRecent(show);
    }, [show, store]);

    if (loading) return <DetailsSkeleton backTo="/series" />;
    if (error) return <DetailsError error={error} onRetry={retry} backTo="/series" />;

    const trailer = pickTrailer(show.videos?.results);
    const offer = bestOffer(localProviders(show['watch/providers']));
    const rating = contentRating(show);
    const years = tvYearRange(show);
    const episodeRuntime = show.episode_run_time?.[0] || show.last_episode_to_air?.runtime;
    const next = show.next_episode_to_air;
    const cast = show.aggregate_credits?.cast || [];
    const recommendations = show.recommendations?.results?.length
        ? show.recommendations.results
        : show.similar?.results;
    const meta = [
        show.number_of_seasons > 0 && plural(show.number_of_seasons, 'season'),
        show.number_of_episodes > 0 && plural(show.number_of_episodes, 'episode'),
        runtime(episodeRuntime),
    ].filter(Boolean);

    return (
        <>
            <DetailHero item={show} trailer={trailer} paused={trailerOpen} posterIcon={TvIcon} backTo="/series">
                <Typography variant="h3" component="h1">
                    {show.title}{' '}
                    {firstYear && (
                        <Box component="span" sx={{ color: 'text.secondary', fontWeight: 400 }}>({firstYear})</Box>
                    )}
                </Typography>
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mt: 1.5, color: 'text.secondary' }}>
                    {rating && <Chip label={rating} size="small" variant="outlined" />}
                    {years && <Typography variant="body2">{years}</Typography>}
                    {meta.map(item => <Typography key={item} variant="body2">• {item}</Typography>)}
                </Stack>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 2 }}>
                    {show.genres.map(g => (
                        <Chip key={g.id} label={g.name} size="small" component={RouterLink} to={`/discover?type=tv&genres=${g.id}`} clickable />
                    ))}
                </Stack>

                <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mt: 3 }}>
                    <RatingBadge vote={show.vote_average} size={60} />
                    <Box sx={{ mr: 1 }}>
                        <Typography variant="subtitle2" sx={{ lineHeight: 1.2 }}>User<br />score</Typography>
                    </Box>
                    {offer && (
                        <Button
                            variant="contained"
                            size="large"
                            href={offer.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            endIcon={<OpenInNewIcon />}
                        >
                            {offer.label}
                        </Button>
                    )}
                    {(trailer || !offer) && (
                        <Button
                            variant={offer ? 'outlined' : 'contained'}
                            color={offer ? 'inherit' : 'primary'}
                            size="large"
                            startIcon={<PlayArrowIcon />}
                            onClick={() => setTrailerOpen(true)}
                            disabled={!trailer}
                        >
                            {trailer ? 'Trailer' : 'No trailer'}
                        </Button>
                    )}
                    <FavoriteButton item={show} sx={roundButton} />
                    <WatchlistButton item={show} sx={roundButton} />
                    <Tooltip title="Share">
                        <IconButton aria-label="Share" onClick={() => sharePage(show.title, store.notify)} sx={roundButton}><ShareIcon /></IconButton>
                    </Tooltip>
                </Stack>

                {show.tagline && (
                    <Typography sx={{ mt: 3, fontStyle: 'italic', color: 'text.secondary' }}>“{show.tagline}”</Typography>
                )}
                <Typography variant="h6" sx={{ mt: 2, mb: 1 }}>Overview</Typography>
                <Typography sx={{ maxWidth: 820, lineHeight: 1.7 }}>{show.overview || 'No overview available.'}</Typography>

                {next && (
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 2, color: 'primary.main' }}>
                        <EventIcon fontSize="small" />
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            Next episode: S{next.season_number} E{next.episode_number}
                            {next.name ? ` · ${next.name}` : ''}
                            {next.air_date ? `, ${longDate(next.air_date)}` : ''}
                        </Typography>
                    </Stack>
                )}

                {show.created_by?.length > 0 && (
                    <Grid container spacing={2} sx={{ mt: 2, maxWidth: 820 }}>
                        {show.created_by.map(person => (
                            <Grid item xs={6} sm={4} key={person.id}>
                                <Link component={RouterLink} to={`/person/${person.id}`} color="inherit" underline="hover" sx={{ fontWeight: 700 }}>
                                    {person.name}
                                </Link>
                                <Typography variant="body2" color="text.secondary">Creator</Typography>
                            </Grid>
                        ))}
                    </Grid>
                )}
            </DetailHero>

            <Grid container spacing={4}>
                <Grid item xs={12} md={9}>
                    {show.seasons?.length > 0 && <SeasonEpisodes key={show.id} show={show} />}
                    {cast.length > 0 && (
                        <MovieRow title="Top cast">
                            {cast.slice(0, 20).map(person => (
                                <CastCard
                                    key={person.id}
                                    person={{ ...person, character: person.roles?.[0]?.character }}
                                    subtitle={person.total_episode_count ? plural(person.total_episode_count, 'episode') : null}
                                />
                            ))}
                        </MovieRow>
                    )}
                    <MovieRow title="You might also like" items={recommendations} />
                </Grid>
                <Grid item xs={12} md={3}>
                    <FactsCard>
                        <Providers providers={show['watch/providers']} />
                        <Divider />
                        <Fact label="Status">{show.status}</Fact>
                        <Fact label="Type">{show.type}</Fact>
                        <Fact label="Original language">{languageName(show.original_language)}</Fact>
                        {show.original_name && show.original_name !== show.title && (
                            <Fact label="Original name">{show.original_name}</Fact>
                        )}
                        <Fact label="Networks">{(show.networks || []).map(n => n.name).join(', ')}</Fact>
                        <Fact label="First aired">{show.first_air_date && longDate(show.first_air_date)}</Fact>
                        <Fact label="Last aired">{show.last_air_date && longDate(show.last_air_date)}</Fact>
                        {show.production_companies?.length > 0 && (
                            <Fact label="Production">{show.production_companies.slice(0, 3).map(c => c.name).join(', ')}</Fact>
                        )}
                        {show.homepage && (
                            <Button variant="outlined" href={show.homepage} target="_blank" rel="noopener noreferrer">
                                Official website
                            </Button>
                        )}
                    </FactsCard>
                </Grid>
            </Grid>

            <TrailerDialog open={trailerOpen} video={trailer} onClose={() => setTrailerOpen(false)} />
        </>
    );
}

export default observer(TvDetails);
