import { Box, Button, Chip, IconButton, Skeleton, Stack, Tooltip, Typography } from "@mui/material";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import InfoIcon from "@mui/icons-material/InfoOutlined";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { useEffect, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import agents, { imageUrl } from "../../api/movie_agent";
import { pickTrailer, year } from "../../utils/format";
import { mediaKey, mediaPath, mediaType } from "../../utils/media";
import TrailerDialog from "./TrailerDialog";
import { WatchlistButton } from "./LibraryButtons";

const ROTATE_MS = 8000;

// Rotating full-bleed streaming hero for a list of movies and/or shows.
export default function HeroBanner({ items, loading, eyebrow = 'Trending now' }) {
    const slides = (items || []).filter(m => m.backdrop_path).slice(0, 6);
    const [index, setIndex] = useState(0);
    const [paused, setPaused] = useState(false);
    const [trailer, setTrailer] = useState({ open: false, video: null });

    useEffect(() => {
        if (paused || slides.length < 2) return undefined;
        const t = setTimeout(() => setIndex(i => (i + 1) % slides.length), ROTATE_MS);
        return () => clearTimeout(t);
    }, [index, paused, slides.length]);

    if (loading || slides.length === 0) {
        return (
            <Skeleton
                variant="rectangular"
                sx={{
                    height: { xs: 540, sm: 620, md: '78vh' },
                    minHeight: 540,
                    maxHeight: 760,
                    mx: { xs: -2, sm: -3 },
                    bgcolor: 'rgba(255,255,255,0.04)',
                }}
            />
        );
    }

    const activeIdx = index % slides.length;
    const movie = slides[activeIdx];
    const isTv = mediaType(movie) === 'tv';
    const releaseYear = year(movie.release_date);
    const score = movie.vote_average ? movie.vote_average.toFixed(1) : null;

    const step = (dir) => setIndex(i => (i + dir + slides.length) % slides.length);

    const playTrailer = async () => {
        setTrailer({ open: true, video: null });
        try {
            const videos = await agents.videos(movie);
            setTrailer({ open: true, video: pickTrailer(videos) });
        } catch (_e) {
            setTrailer({ open: true, video: null });
        }
    };

    return (
        <Box
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            sx={{
                position: 'relative',
                height: { xs: 540, sm: 620, md: '80vh' },
                minHeight: 540,
                maxHeight: 780,
                mx: { xs: -2, sm: -3 },
                overflow: 'hidden',
                bgcolor: '#06070a',
                '&:hover .hero-nav': { opacity: 1 },
            }}
        >
            {slides.map((m, i) => (
                <Box
                    key={mediaKey(m)}
                    component="img"
                    src={imageUrl(m.backdrop_path, 'w1280')}
                    alt=""
                    sx={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        objectPosition: 'center 20%',
                        opacity: i === activeIdx ? 1 : 0,
                        transform: i === activeIdx ? 'scale(1.05)' : 'scale(1)',
                        transition: 'opacity 1s ease, transform 8s linear',
                    }}
                />
            ))}

            {/* Cinematic multi-directional vignette scrim */}
            <Box
                sx={{
                    position: 'absolute',
                    inset: 0,
                    background: [
                        'linear-gradient(90deg, rgba(6,7,10,0.94) 0%, rgba(6,7,10,0.68) 38%, rgba(6,7,10,0.18) 70%, rgba(6,7,10,0.05) 100%)',
                        'linear-gradient(0deg, #06070a 0%, rgba(6,7,10,0.72) 18%, rgba(6,7,10,0) 52%)',
                        'linear-gradient(180deg, rgba(6,7,10,0.65) 0%, rgba(6,7,10,0) 24%)',
                    ].join(', '),
                }}
            />

            {/* Content block */}
            <Stack
                spacing={2}
                sx={{
                    position: 'absolute',
                    left: { xs: 20, sm: 32, md: 64 },
                    right: { xs: 20, sm: 32, md: 'auto' },
                    bottom: { xs: 56, md: 92 },
                    maxWidth: { xs: '100%', md: 620 },
                    zIndex: 2,
                }}
            >
                <Stack direction="row" spacing={1.25} alignItems="center">
                    <Box
                        sx={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 0.9,
                            px: 1.4,
                            py: 0.45,
                            borderRadius: 999,
                            bgcolor: 'rgba(229, 9, 20, 0.18)',
                            border: '1px solid rgba(229, 9, 20, 0.45)',
                            backdropFilter: 'blur(8px)',
                        }}
                    >
                        <Box
                            sx={{
                                width: 7,
                                height: 7,
                                borderRadius: '50%',
                                bgcolor: 'primary.main',
                                boxShadow: '0 0 8px #e50914',
                            }}
                        />
                        <Typography
                            variant="caption"
                            sx={{
                                fontWeight: 700,
                                letterSpacing: '0.12em',
                                textTransform: 'uppercase',
                                color: '#fff',
                                lineHeight: 1,
                            }}
                        >
                            {eyebrow}
                        </Typography>
                    </Box>
                </Stack>

                <Typography
                    variant="h2"
                    component="h1"
                    sx={{
                        fontSize: { xs: '2.1rem', sm: '2.9rem', md: '3.6rem' },
                        lineHeight: 1.06,
                        letterSpacing: '-0.03em',
                        color: '#ffffff',
                        textShadow: '0 4px 28px rgba(0,0,0,0.65)',
                    }}
                >
                    {movie.title}
                </Typography>

                <Stack direction="row" spacing={1.25} alignItems="center" flexWrap="wrap" useFlexGap>
                    {score && (
                        <Box
                            sx={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 0.4,
                                px: 1.1,
                                py: 0.35,
                                borderRadius: 1.5,
                                bgcolor: 'rgba(245, 197, 24, 0.16)',
                                border: '1px solid rgba(245, 197, 24, 0.38)',
                                color: 'secondary.main',
                                fontWeight: 700,
                                fontSize: '0.85rem',
                            }}
                        >
                            <StarRoundedIcon sx={{ fontSize: 16 }} />
                            {score}
                        </Box>
                    )}
                    {releaseYear && (
                        <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.85)', fontWeight: 600 }}>
                            {releaseYear}
                        </Typography>
                    )}
                    <Chip
                        label={isTv ? 'TV Series' : 'Movie'}
                        size="small"
                        sx={{
                            height: 22,
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            letterSpacing: '0.06em',
                            textTransform: 'uppercase',
                            bgcolor: 'rgba(255,255,255,0.12)',
                            color: '#fff',
                            border: '1px solid rgba(255,255,255,0.18)',
                        }}
                    />
                </Stack>

                <Typography
                    sx={{
                        color: 'rgba(242,243,245,0.84)',
                        fontSize: { xs: '0.95rem', md: '1.05rem' },
                        lineHeight: 1.6,
                        maxWidth: 560,
                        display: '-webkit-box',
                        WebkitLineClamp: 3,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        textShadow: '0 1px 12px rgba(0,0,0,0.6)',
                    }}
                >
                    {movie.overview}
                </Typography>

                <Stack direction="row" spacing={1.5} alignItems="center" sx={{ pt: 1 }} flexWrap="wrap" useFlexGap>
                    <Button
                        variant="contained"
                        size="large"
                        startIcon={<PlayArrowIcon sx={{ fontSize: '1.45rem !important' }} />}
                        onClick={playTrailer}
                        sx={{
                            bgcolor: '#ffffff',
                            color: '#06070a',
                            fontWeight: 700,
                            px: 3.5,
                            boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
                            '&:hover': {
                                bgcolor: 'rgba(255,255,255,0.88)',
                                transform: 'translateY(-1px)',
                            },
                        }}
                    >
                        Watch Trailer
                    </Button>
                    <Button
                        variant="contained"
                        size="large"
                        startIcon={<InfoIcon />}
                        component={RouterLink}
                        to={mediaPath(movie)}
                        sx={{
                            bgcolor: 'rgba(255,255,255,0.14)',
                            color: '#ffffff',
                            backdropFilter: 'blur(14px)',
                            border: '1px solid rgba(255,255,255,0.2)',
                            '&:hover': {
                                bgcolor: 'rgba(255,255,255,0.24)',
                                borderColor: 'rgba(255,255,255,0.35)',
                            },
                        }}
                    >
                        More Info
                    </Button>
                    <WatchlistButton
                        item={movie}
                        sx={{
                            width: 46,
                            height: 46,
                            bgcolor: 'rgba(255,255,255,0.12)',
                            backdropFilter: 'blur(14px)',
                            border: '1px solid rgba(255,255,255,0.22)',
                            '&:hover': { bgcolor: 'rgba(255,255,255,0.22)' },
                        }}
                    />
                </Stack>
            </Stack>

            {/* Subtle hover prev/next arrows on desktop */}
            {slides.length > 1 && (
                <>
                    <IconButton
                        className="hero-nav"
                        aria-label="Previous featured title"
                        onClick={() => step(-1)}
                        sx={{
                            display: { xs: 'none', md: 'inline-flex' },
                            position: 'absolute',
                            left: 16,
                            top: '50%',
                            transform: 'translateY(-50%)',
                            zIndex: 2,
                            opacity: 0,
                            bgcolor: 'rgba(6,7,10,0.55)',
                            backdropFilter: 'blur(10px)',
                            border: '1px solid rgba(255,255,255,0.15)',
                            color: '#fff',
                            transition: 'opacity .25s ease, background-color .2s ease',
                            '&:hover': { bgcolor: 'rgba(6,7,10,0.85)' },
                            '&:focus-visible': { opacity: 1 },
                        }}
                    >
                        <ChevronLeftIcon />
                    </IconButton>
                    <IconButton
                        className="hero-nav"
                        aria-label="Next featured title"
                        onClick={() => step(1)}
                        sx={{
                            display: { xs: 'none', md: 'inline-flex' },
                            position: 'absolute',
                            right: 16,
                            top: '50%',
                            transform: 'translateY(-50%)',
                            zIndex: 2,
                            opacity: 0,
                            bgcolor: 'rgba(6,7,10,0.55)',
                            backdropFilter: 'blur(10px)',
                            border: '1px solid rgba(255,255,255,0.15)',
                            color: '#fff',
                            transition: 'opacity .25s ease, background-color .2s ease',
                            '&:hover': { bgcolor: 'rgba(6,7,10,0.85)' },
                            '&:focus-visible': { opacity: 1 },
                        }}
                    >
                        <ChevronRightIcon />
                    </IconButton>
                </>
            )}

            {/* Streaming slide selector indicators */}
            {slides.length > 1 && (
                <Stack
                    direction="row"
                    spacing={1}
                    alignItems="center"
                    sx={{
                        position: 'absolute',
                        bottom: { xs: 20, md: 44 },
                        left: { xs: 20, sm: 32, md: 'auto' },
                        right: { xs: 'auto', md: 64 },
                        zIndex: 2,
                    }}
                >
                    {slides.map((m, i) => {
                        const active = i === activeIdx;
                        return (
                            <Tooltip key={mediaKey(m)} title={m.title} placement="top">
                                <Box
                                    component="button"
                                    aria-label={`Show ${m.title}`}
                                    aria-current={active ? 'true' : undefined}
                                    onClick={() => setIndex(i)}
                                    sx={{
                                        width: active ? 36 : 12,
                                        height: 5,
                                        p: 0,
                                        border: 0,
                                        borderRadius: 999,
                                        cursor: 'pointer',
                                        bgcolor: active ? '#ffffff' : 'rgba(255,255,255,0.3)',
                                        boxShadow: active ? '0 0 10px rgba(255,255,255,0.5)' : 'none',
                                        transition: 'width .35s ease, background-color .25s ease',
                                        '&:hover': { bgcolor: active ? '#ffffff' : 'rgba(255,255,255,0.6)' },
                                    }}
                                />
                            </Tooltip>
                        );
                    })}
                </Stack>
            )}

            <TrailerDialog
                open={trailer.open}
                video={trailer.video}
                onClose={() => setTrailer({ open: false, video: null })}
            />
        </Box>
    );
}
