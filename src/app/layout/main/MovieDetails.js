import { Box, Button, Chip, Divider, Grid, IconButton, Link, Stack, Tooltip, Typography } from "@mui/material";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import PlayCircleIcon from "@mui/icons-material/PlayCircleFilled";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import ShareIcon from "@mui/icons-material/IosShare";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import { observer } from "mobx-react-lite";
import { useEffect, useMemo, useState } from "react";
import { Link as RouterLink, useParams } from "react-router-dom";
import agents, { imageUrl, streamMovieUrl } from "../../api/movie_agent";
import { findFullMovie } from "../../api/archive";
import { useAsync, useDocumentTitle } from "../../hooks/useAsync";
import { useStore } from "../../store/store";
import { languageName, longDate, money, pickTrailer, region, runtime, year } from "../../utils/format";
import MovieRow from "../components/MovieRow";
import TrailerDialog from "../components/TrailerDialog";
import FullMovieDialog from "../components/FullMovieDialog";
import StreamPlayerDialog from "../components/StreamPlayerDialog";
import {
    bestOffer, CastCard, DetailHero, DetailsError, DetailsSkeleton, Fact, FactsCard, localProviders, primaryCtaSx, Providers, roundButton, secondaryCtaSx, sharePage,
} from "../components/DetailParts";
import { FavoriteButton, WatchlistButton } from "../components/LibraryButtons";

const certification = (movie) => {
    const results = movie.release_dates?.results || [];
    const local = results.find(r => r.iso_3166_1 === region()) || results.find(r => r.iso_3166_1 === 'US');
    return local?.release_dates.find(d => d.certification)?.certification || '';
};

function MovieDetails() {
    const { id } = useParams();
    const store = useStore();
    const { data: movie, loading, error, retry } = useAsync(() => agents.Movies.details(id), [id]);
    const [trailerOpen, setTrailerOpen] = useState(false);
    const [playerOpen, setPlayerOpen] = useState(false);
    const [streamOpen, setStreamOpen] = useState(false);
    const [archiveId, setArchiveId] = useState(null);
    useDocumentTitle(movie ? `${movie.title} (${year(movie.release_date)})` : '');

    useEffect(() => {
        if (movie) store.addRecent(movie);
    }, [movie, store]);

    // Look for a free, public-domain copy of the full film.
    useEffect(() => {
        let active = true;
        setArchiveId(null);
        if (movie) findFullMovie(movie).then(found => active && setArchiveId(found));
        return () => { active = false; };
    }, [movie]);

    const crew = useMemo(() => {
        if (!movie) return [];
        const jobs = ['Director', 'Screenplay', 'Writer', 'Story', 'Novel'];
        const people = new Map();
        movie.credits.crew
            .filter(c => jobs.includes(c.job))
            .forEach(c => {
                const entry = people.get(c.id) || { id: c.id, name: c.name, jobs: [] };
                entry.jobs.push(c.job);
                people.set(c.id, entry);
            });
        return [...people.values()].slice(0, 6);
    }, [movie]);

    if (loading) return <DetailsSkeleton backTo="/movies" />;
    if (error) return <DetailsError error={error} onRetry={retry} backTo="/movies" />;

    const trailer = pickTrailer(movie.videos?.results);
    const offer = bestOffer(localProviders(movie['watch/providers']));
    const streamUrl = streamMovieUrl(movie.id, {
        title: movie.title,
        poster: imageUrl(movie.backdrop_path, 'w1280'),
    });
    const hasPrimary = Boolean(streamUrl || archiveId || offer);
    const rating = certification(movie);
    const recommendations = movie.recommendations?.results?.length
        ? movie.recommendations.results
        : movie.similar?.results;

    return (
        <>
            <DetailHero item={movie} trailer={trailer} paused={trailerOpen || playerOpen || streamOpen} backTo="/movies">
                <Typography variant="h3" component="h1">
                    {movie.title}{' '}
                    {movie.release_date && (
                        <Box component="span" sx={{ color: 'text.secondary', fontWeight: 400 }}>({year(movie.release_date)})</Box>
                    )}
                </Typography>
                <Stack direction="row" spacing={1.25} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mt: 1.75, color: 'text.secondary' }}>
                    {movie.vote_average > 0 && (
                        <Box
                            sx={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 0.4,
                                px: 1.1,
                                py: 0.3,
                                borderRadius: 1.5,
                                bgcolor: 'rgba(245, 197, 24, 0.16)',
                                border: '1px solid rgba(245, 197, 24, 0.38)',
                                color: 'secondary.main',
                                fontWeight: 700,
                                fontSize: '0.85rem',
                            }}
                        >
                            <StarRoundedIcon sx={{ fontSize: 16 }} />
                            {movie.vote_average.toFixed(1)}
                        </Box>
                    )}
                    {rating && (
                        <Chip
                            label={rating}
                            size="small"
                            variant="outlined"
                            sx={{ height: 24, borderColor: 'rgba(255,255,255,0.28)', color: '#fff', fontWeight: 600 }}
                        />
                    )}
                    {movie.release_date && <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)' }}>{longDate(movie.release_date)}</Typography>}
                    {movie.runtime > 0 && <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)' }}>• {runtime(movie.runtime)}</Typography>}
                </Stack>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 2 }}>
                    {movie.genres.map(g => (
                        <Chip
                            key={g.id}
                            label={g.name}
                            size="small"
                            component={RouterLink}
                            to={`/discover?genres=${g.id}`}
                            clickable
                            sx={{
                                bgcolor: 'rgba(255,255,255,0.08)',
                                border: '1px solid rgba(255,255,255,0.14)',
                                color: 'rgba(255,255,255,0.9)',
                                '&:hover': { bgcolor: 'rgba(255,255,255,0.18)' },
                            }}
                        />
                    ))}
                </Stack>

                <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mt: 3 }}>
                    {streamUrl && (
                        <Button
                            variant="contained"
                            size="large"
                            startIcon={<PlayArrowIcon sx={{ fontSize: '1.45rem !important' }} />}
                            onClick={() => setStreamOpen(true)}
                            sx={primaryCtaSx}
                        >
                            Watch Now
                        </Button>
                    )}
                    {archiveId ? (
                        <Button
                            variant="contained"
                            size="large"
                            startIcon={<PlayCircleIcon />}
                            onClick={() => setPlayerOpen(true)}
                            sx={streamUrl ? secondaryCtaSx : primaryCtaSx}
                        >
                            Watch full movie · Free
                        </Button>
                    ) : offer && !streamUrl && (
                        <Button
                            variant="contained"
                            size="large"
                            href={offer.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            endIcon={<OpenInNewIcon />}
                            sx={primaryCtaSx}
                        >
                            {offer.label}
                        </Button>
                    )}
                    {(trailer || !hasPrimary) && (
                        <Button
                            variant="contained"
                            size="large"
                            startIcon={<PlayArrowIcon />}
                            onClick={() => setTrailerOpen(true)}
                            disabled={!trailer}
                            sx={hasPrimary ? secondaryCtaSx : primaryCtaSx}
                        >
                            {trailer ? 'Watch Trailer' : 'No trailer'}
                        </Button>
                    )}
                    <FavoriteButton item={movie} sx={roundButton} />
                    <WatchlistButton item={movie} sx={roundButton} />
                    <Tooltip title="Share">
                        <IconButton aria-label="Share" onClick={() => sharePage(movie.title, store.notify)} sx={roundButton}><ShareIcon /></IconButton>
                    </Tooltip>
                </Stack>

                {movie.tagline && (
                    <Typography sx={{ mt: 3, fontStyle: 'italic', color: 'text.secondary' }}>“{movie.tagline}”</Typography>
                )}
                <Typography variant="h6" sx={{ mt: 2, mb: 1 }}>Overview</Typography>
                <Typography sx={{ maxWidth: 820, lineHeight: 1.7 }}>{movie.overview || 'No overview available.'}</Typography>

                {crew.length > 0 && (
                    <Grid container spacing={2} sx={{ mt: 2, maxWidth: 820 }}>
                        {crew.map(person => (
                            <Grid item xs={6} sm={4} key={person.id}>
                                <Link component={RouterLink} to={`/person/${person.id}`} color="inherit" underline="hover" sx={{ fontWeight: 700 }}>
                                    {person.name}
                                </Link>
                                <Typography variant="body2" color="text.secondary">{person.jobs.join(', ')}</Typography>
                            </Grid>
                        ))}
                    </Grid>
                )}
            </DetailHero>

            <Grid container spacing={4}>
                <Grid item xs={12} md={9}>
                    {movie.credits.cast.length > 0 && (
                        <MovieRow title="Top cast">
                            {movie.credits.cast.slice(0, 20).map(person => <CastCard key={person.credit_id} person={person} />)}
                        </MovieRow>
                    )}
                    <MovieRow title="You might also like" items={recommendations} />
                </Grid>
                <Grid item xs={12} md={3}>
                    <FactsCard>
                        <Providers providers={movie['watch/providers']} />
                        <Divider />
                        <Fact label="Status">{movie.status}</Fact>
                        <Fact label="Original language">{languageName(movie.original_language)}</Fact>
                        {movie.original_title !== movie.title && <Fact label="Original title">{movie.original_title}</Fact>}
                        <Fact label="Budget">{money(movie.budget)}</Fact>
                        <Fact label="Revenue">{money(movie.revenue)}</Fact>
                        {movie.production_companies?.length > 0 && (
                            <Fact label="Production">{movie.production_companies.slice(0, 3).map(c => c.name).join(', ')}</Fact>
                        )}
                        {movie.homepage && (
                            <Button variant="outlined" href={movie.homepage} target="_blank" rel="noopener noreferrer">
                                Official website
                            </Button>
                        )}
                    </FactsCard>
                </Grid>
            </Grid>

            <TrailerDialog open={trailerOpen} video={trailer} onClose={() => setTrailerOpen(false)} />
            <FullMovieDialog archiveId={archiveId} title={movie.title} open={playerOpen} onClose={() => setPlayerOpen(false)} />
            <StreamPlayerDialog
                open={streamOpen}
                onClose={() => setStreamOpen(false)}
                src={streamUrl}
                title={movie.title}
            />
        </>
    );
}

export default observer(MovieDetails);
