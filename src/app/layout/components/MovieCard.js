import { Box, Card, CardActionArea, Skeleton, Stack, Typography } from "@mui/material";
import MovieIcon from "@mui/icons-material/MovieOutlined";
import TvIcon from "@mui/icons-material/TvOutlined";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import { Link as RouterLink } from "react-router-dom";
import { imageUrl } from "../../api/movie_agent";
import { year } from "../../utils/format";
import { mediaPath, mediaType } from "../../utils/media";
import { FavoriteButton, WatchlistButton } from "./LibraryButtons";

export function PosterPlaceholder({ icon: Icon = MovieIcon }) {
    return (
        <Box
            sx={{
                position: 'absolute',
                inset: 0,
                display: 'grid',
                placeItems: 'center',
                color: 'text.secondary',
                background: 'linear-gradient(135deg, #1b1f2e 0%, #0e1017 100%)',
            }}
        >
            <Icon sx={{ fontSize: 44, opacity: 0.35 }} />
        </Box>
    );
}

export function MovieCardSkeleton({ variant = 'poster' }) {
    if (variant === 'backdrop') {
        return (
            <Box>
                <Skeleton
                    variant="rounded"
                    sx={{ width: '100%', height: 'auto', aspectRatio: '16 / 9', borderRadius: 2.5, bgcolor: 'rgba(255,255,255,0.05)' }}
                />
            </Box>
        );
    }
    return (
        <Box>
            <Skeleton
                variant="rounded"
                sx={{ width: '100%', height: 'auto', aspectRatio: '2 / 3', borderRadius: 2.5, bgcolor: 'rgba(255,255,255,0.05)' }}
            />
            <Skeleton width="78%" sx={{ mt: 1, bgcolor: 'rgba(255,255,255,0.05)' }} />
            <Skeleton width="42%" sx={{ bgcolor: 'rgba(255,255,255,0.04)' }} />
        </Box>
    );
}

function ScorePill({ vote, sx }) {
    if (!vote) return null;
    return (
        <Box
            sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.35,
                px: 0.85,
                py: 0.25,
                borderRadius: 1.25,
                bgcolor: 'rgba(6, 7, 10, 0.72)',
                backdropFilter: 'blur(8px)',
                border: '1px solid rgba(255,255,255,0.12)',
                color: '#fff',
                fontSize: '0.73rem',
                fontWeight: 700,
                lineHeight: 1.2,
                pointerEvents: 'none',
                ...sx,
            }}
        >
            <StarRoundedIcon sx={{ fontSize: 13, color: 'secondary.main' }} />
            {vote.toFixed(1)}
        </Box>
    );
}

const actionBtnSx = {
    bgcolor: 'rgba(6, 7, 10, 0.72)',
    backdropFilter: 'blur(8px)',
    border: '1px solid rgba(255,255,255,0.16)',
    '&:hover': { bgcolor: 'rgba(229, 9, 20, 0.85)', borderColor: 'rgba(229, 9, 20, 0.9)' },
};

function BackdropCard({ movie }) {
    const backdrop = imageUrl(movie.backdrop_path, 'w780') || imageUrl(movie.poster_path, 'w500');
    const isTv = mediaType(movie) === 'tv';
    const to = mediaPath(movie);
    const releaseYear = year(movie.release_date);

    return (
        <Box sx={{ minWidth: 0 }}>
            <Card
                sx={{
                    position: 'relative',
                    borderRadius: 2.5,
                    overflow: 'hidden',
                    bgcolor: 'background.paper',
                    border: '1px solid rgba(255,255,255,0.08)',
                    transition: 'transform .28s cubic-bezier(0.22, 1, 0.36, 1), box-shadow .28s ease, border-color .28s ease',
                    '&:hover, &:focus-within': {
                        transform: 'translateY(-4px)',
                        borderColor: 'rgba(255,255,255,0.28)',
                        boxShadow: '0 18px 40px rgba(0,0,0,0.65)',
                    },
                    '&:hover .card-img, &:focus-within .card-img': { transform: 'scale(1.06)' },
                    '&:hover .card-play, &:focus-within .card-play': { opacity: 1, transform: 'translate(-50%, -50%) scale(1)' },
                    '&:hover .card-actions, &:focus-within .card-actions': { opacity: 1, pointerEvents: 'auto' },
                }}
            >
                <CardActionArea component={RouterLink} to={to} aria-label={movie.title}>
                    <Box sx={{ position: 'relative', aspectRatio: '16 / 9' }}>
                        {backdrop ? (
                            <Box
                                className="card-img"
                                component="img"
                                src={backdrop}
                                alt=""
                                loading="lazy"
                                sx={{
                                    position: 'absolute',
                                    inset: 0,
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'cover',
                                    transition: 'transform .5s cubic-bezier(0.22, 1, 0.36, 1)',
                                }}
                            />
                        ) : <PosterPlaceholder icon={isTv ? TvIcon : MovieIcon} />}

                        <Box
                            sx={{
                                position: 'absolute',
                                inset: 0,
                                background: 'linear-gradient(to top, rgba(6,7,10,0.92) 0%, rgba(6,7,10,0.38) 46%, rgba(6,7,10,0.05) 100%)',
                                pointerEvents: 'none',
                            }}
                        />

                        <ScorePill vote={movie.vote_average} sx={{ position: 'absolute', top: 10, left: 10 }} />

                        <Box
                            className="card-play"
                            sx={{
                                position: 'absolute',
                                top: '44%',
                                left: '50%',
                                transform: 'translate(-50%, -50%) scale(0.85)',
                                width: 46,
                                height: 46,
                                borderRadius: '50%',
                                display: 'grid',
                                placeItems: 'center',
                                bgcolor: 'rgba(255,255,255,0.92)',
                                color: '#06070a',
                                boxShadow: '0 8px 24px rgba(0,0,0,0.55)',
                                opacity: 0,
                                pointerEvents: 'none',
                                transition: 'opacity .22s ease, transform .25s ease',
                            }}
                        >
                            <PlayArrowRoundedIcon sx={{ fontSize: 28 }} />
                        </Box>

                        <Box sx={{ position: 'absolute', left: 14, right: 14, bottom: 12, pointerEvents: 'none' }}>
                            <Typography
                                variant="subtitle1"
                                noWrap
                                sx={{ fontWeight: 700, color: '#fff', lineHeight: 1.25, textShadow: '0 1px 8px rgba(0,0,0,0.7)' }}
                            >
                                {movie.title}
                            </Typography>
                            <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.25 }}>
                                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.72)', fontWeight: 500 }}>
                                    {releaseYear || 'TBA'}{isTv ? ' · Series' : ' · Movie'}
                                </Typography>
                            </Stack>
                        </Box>
                    </Box>
                </CardActionArea>

                <Box
                    className="card-actions"
                    sx={{
                        position: 'absolute',
                        top: 8,
                        right: 8,
                        display: 'flex',
                        gap: 0.5,
                        opacity: { xs: 1, md: 0 },
                        pointerEvents: { xs: 'auto', md: 'none' },
                        transition: 'opacity .2s ease',
                    }}
                >
                    <FavoriteButton item={movie} size="small" sx={actionBtnSx} />
                    <WatchlistButton item={movie} size="small" sx={actionBtnSx} />
                </Box>
            </Card>
        </Box>
    );
}

function PosterCard({ movie, rank }) {
    const poster = imageUrl(movie.poster_path, 'w342');
    const isTv = mediaType(movie) === 'tv';
    const to = mediaPath(movie);

    const card = (
        <Box sx={{ minWidth: 0, flexGrow: 1 }}>
            <Card
                sx={{
                    position: 'relative',
                    borderRadius: 2.5,
                    overflow: 'hidden',
                    bgcolor: 'background.paper',
                    border: '1px solid rgba(255,255,255,0.08)',
                    transition: 'transform .28s cubic-bezier(0.22, 1, 0.36, 1), box-shadow .28s ease, border-color .28s ease',
                    '&:hover, &:focus-within': {
                        transform: 'translateY(-5px)',
                        borderColor: 'rgba(255,255,255,0.28)',
                        boxShadow: '0 18px 38px rgba(0,0,0,0.68)',
                    },
                    '&:hover .card-img, &:focus-within .card-img': { transform: 'scale(1.05)' },
                    '&:hover .card-hover-scrim, &:focus-within .card-hover-scrim': { opacity: 1 },
                    '&:hover .card-actions, &:focus-within .card-actions': { opacity: 1, pointerEvents: 'auto' },
                }}
            >
                <CardActionArea component={RouterLink} to={to} aria-label={movie.title}>
                    <Box sx={{ position: 'relative', aspectRatio: '2 / 3' }}>
                        {poster ? (
                            <Box
                                className="card-img"
                                component="img"
                                src={poster}
                                alt=""
                                loading="lazy"
                                sx={{
                                    position: 'absolute',
                                    inset: 0,
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'cover',
                                    transition: 'transform .45s cubic-bezier(0.22, 1, 0.36, 1)',
                                }}
                            />
                        ) : <PosterPlaceholder icon={isTv ? TvIcon : MovieIcon} />}

                        <Box
                            sx={{
                                position: 'absolute',
                                inset: 0,
                                background: 'linear-gradient(to top, rgba(6,7,10,0.72) 0%, transparent 38%)',
                                pointerEvents: 'none',
                            }}
                        />

                        <ScorePill vote={movie.vote_average} sx={{ position: 'absolute', top: 8, left: 8 }} />

                        {/* Hover play cue */}
                        <Box
                            className="card-hover-scrim"
                            sx={{
                                position: 'absolute',
                                inset: 0,
                                display: 'grid',
                                placeItems: 'center',
                                bgcolor: 'rgba(6, 7, 10, 0.28)',
                                opacity: 0,
                                pointerEvents: 'none',
                                transition: 'opacity .22s ease',
                            }}
                        >
                            <Box
                                sx={{
                                    width: 44,
                                    height: 44,
                                    borderRadius: '50%',
                                    display: 'grid',
                                    placeItems: 'center',
                                    bgcolor: 'rgba(255,255,255,0.92)',
                                    color: '#06070a',
                                    boxShadow: '0 8px 22px rgba(0,0,0,0.5)',
                                }}
                            >
                                <PlayArrowRoundedIcon sx={{ fontSize: 26 }} />
                            </Box>
                        </Box>
                    </Box>
                </CardActionArea>

                <Box
                    className="card-actions"
                    sx={{
                        position: 'absolute',
                        top: 8,
                        right: 8,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 0.5,
                        opacity: { xs: 1, md: 0 },
                        pointerEvents: { xs: 'auto', md: 'none' },
                        transition: 'opacity .2s ease',
                    }}
                >
                    <FavoriteButton item={movie} size="small" sx={actionBtnSx} />
                    <WatchlistButton item={movie} size="small" sx={actionBtnSx} />
                </Box>
            </Card>

            <Typography
                component={RouterLink}
                to={to}
                variant="subtitle2"
                noWrap
                title={movie.title}
                sx={{
                    display: 'block',
                    mt: 1,
                    fontWeight: 600,
                    color: 'text.primary',
                    textDecoration: 'none',
                    '&:hover': { color: '#fff' },
                }}
            >
                {movie.title}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.3 }}>
                {year(movie.release_date) || 'TBA'}{isTv ? ' · Series' : ''}
            </Typography>
        </Box>
    );

    if (!rank) return card;

    return (
        <Box sx={{ display: 'flex', alignItems: 'flex-end', minWidth: 0, position: 'relative' }}>
            <Typography
                aria-hidden="true"
                sx={{
                    fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
                    fontWeight: 800,
                    fontSize: { xs: '4.2rem', sm: '5.2rem', md: '6rem' },
                    lineHeight: 0.8,
                    letterSpacing: '-0.06em',
                    width: { xs: 44, sm: 54, md: 64 },
                    textAlign: 'right',
                    color: '#0c0e14',
                    WebkitTextStroke: '2px rgba(255,255,255,0.42)',
                    userSelect: 'none',
                    mr: -0.9,
                    mb: 4.5,
                    zIndex: 0,
                    flexShrink: 0,
                    textShadow: '0 8px 24px rgba(0,0,0,0.6)',
                }}
            >
                {rank}
            </Typography>
            <Box sx={{ position: 'relative', zIndex: 1, minWidth: 0, flexGrow: 1 }}>
                {card}
            </Box>
        </Box>
    );
}

// A streaming card for a movie or show (any normalized TMDB item).
export default function MovieCard({ movie, variant = 'poster', rank }) {
    if (variant === 'backdrop') return <BackdropCard movie={movie} />;
    return <PosterCard movie={movie} rank={variant === 'ranked' ? rank : undefined} />;
}
