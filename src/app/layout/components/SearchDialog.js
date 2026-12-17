import {
    Box, Button, Chip, CircularProgress, Dialog, Divider, IconButton, InputBase, List, ListItemButton, Stack, Typography,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import CloseIcon from "@mui/icons-material/Close";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import MovieIcon from "@mui/icons-material/MovieOutlined";
import TvIcon from "@mui/icons-material/TvOutlined";
import TrendingUpRoundedIcon from "@mui/icons-material/TrendingUpRounded";
import HistoryRoundedIcon from "@mui/icons-material/HistoryRounded";
import { observer } from "mobx-react-lite";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import agents, { imageUrl } from "../../api/movie_agent";
import { useStore } from "../../store/store";
import { year } from "../../utils/format";
import { mediaKey, mediaPath, mediaType } from "../../utils/media";

const MAX_PREVIEW_RESULTS = 8;

function ResultRow({ item, onSelect }) {
    const poster = imageUrl(item.poster_path, 'w154');
    const isTv = mediaType(item) === 'tv';
    const releaseYear = year(item.release_date);

    return (
        <ListItemButton
            onClick={() => onSelect(mediaPath(item))}
            sx={{
                borderRadius: 2,
                py: 1,
                px: 1.5,
                gap: 1.75,
                alignItems: 'center',
                '&:hover': { bgcolor: 'rgba(255,255,255,0.07)' },
            }}
        >
            <Box
                sx={{
                    width: 44,
                    height: 64,
                    borderRadius: 1.25,
                    overflow: 'hidden',
                    flexShrink: 0,
                    bgcolor: 'rgba(255,255,255,0.06)',
                    display: 'grid',
                    placeItems: 'center',
                    border: '1px solid rgba(255,255,255,0.08)',
                }}
            >
                {poster ? (
                    <Box
                        component="img"
                        src={poster}
                        alt=""
                        sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                ) : isTv ? (
                    <TvIcon sx={{ fontSize: 22, color: 'text.secondary', opacity: 0.5 }} />
                ) : (
                    <MovieIcon sx={{ fontSize: 22, color: 'text.secondary', opacity: 0.5 }} />
                )}
            </Box>

            <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                <Stack direction="row" spacing={1} alignItems="center">
                    <Typography variant="subtitle2" noWrap sx={{ fontWeight: 700, color: '#fff' }}>
                        {item.title}
                    </Typography>
                    <Chip
                        label={isTv ? 'Series' : 'Movie'}
                        size="small"
                        sx={{
                            height: 20,
                            fontSize: '0.68rem',
                            fontWeight: 600,
                            bgcolor: 'rgba(255,255,255,0.08)',
                            color: 'rgba(255,255,255,0.8)',
                            flexShrink: 0,
                        }}
                    />
                </Stack>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.35 }}>
                    {item.vote_average > 0 && (
                        <Stack direction="row" spacing={0.25} alignItems="center" sx={{ color: 'secondary.main' }}>
                            <StarRoundedIcon sx={{ fontSize: 14 }} />
                            <Typography variant="caption" sx={{ fontWeight: 700 }}>
                                {item.vote_average.toFixed(1)}
                            </Typography>
                        </Stack>
                    )}
                    {releaseYear && (
                        <Typography variant="caption" color="text.secondary">
                            {releaseYear}
                        </Typography>
                    )}
                </Stack>
                {item.overview && (
                    <Typography
                        variant="caption"
                        color="text.secondary"
                        noWrap
                        sx={{ display: 'block', mt: 0.25 }}
                    >
                        {item.overview}
                    </Typography>
                )}
            </Box>
        </ListItemButton>
    );
}

// Spotlight-style search modal with live debounced results and quick trending/recent picks.
function SearchDialog({ open, onClose }) {
    const navigate = useNavigate();
    const store = useStore();
    const inputRef = useRef(null);

    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const [totalResults, setTotalResults] = useState(0);
    const [loading, setLoading] = useState(false);
    const [trending, setTrending] = useState([]);

    // Focus input when opened & load trending suggestions once
    useEffect(() => {
        if (!open) return undefined;
        const t = setTimeout(() => inputRef.current?.focus(), 40);
        if (trending.length === 0) {
            agents.trendingAll(1)
                .then(data => setTrending((data.results || []).slice(0, 6)))
                .catch(() => {});
        }
        return () => clearTimeout(t);
    }, [open, trending.length]);

    // Debounced live search
    useEffect(() => {
        if (!open) return undefined;
        const trimmed = query.trim();
        if (!trimmed) {
            setResults([]);
            setTotalResults(0);
            setLoading(false);
            return undefined;
        }

        let cancelled = false;
        setLoading(true);
        const timer = setTimeout(() => {
            agents.searchAll(trimmed, 1)
                .then(data => {
                    if (cancelled) return;
                    setResults((data.results || []).slice(0, MAX_PREVIEW_RESULTS));
                    setTotalResults(data.total_results || 0);
                })
                .catch(() => {
                    if (cancelled) return;
                    setResults([]);
                    setTotalResults(0);
                })
                .finally(() => {
                    if (!cancelled) setLoading(false);
                });
        }, 250);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [open, query]);

    const goTo = (path) => {
        onClose();
        navigate(path);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const trimmed = query.trim();
        if (!trimmed) return;
        onClose();
        navigate(`/search?q=${encodeURIComponent(trimmed)}`);
    };

    const trimmed = query.trim();

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth="md"
            fullWidth
            PaperProps={{
                sx: {
                    alignSelf: 'flex-start',
                    mt: { xs: 2, sm: 8 },
                    mx: { xs: 1.5, sm: 3 },
                    maxHeight: { xs: 'calc(100vh - 32px)', sm: 'min(78vh, 680px)' },
                    borderRadius: 3.5,
                    bgcolor: 'rgba(13, 15, 22, 0.96)',
                    backdropFilter: 'blur(24px)',
                    border: '1px solid rgba(255,255,255,0.14)',
                    boxShadow: '0 28px 80px rgba(0,0,0,0.85)',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                },
            }}
        >
            {/* Search input header */}
            <Box
                component="form"
                role="search"
                onSubmit={handleSubmit}
                sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.25,
                    px: 2.5,
                    py: 1.75,
                    borderBottom: '1px solid rgba(255,255,255,0.08)',
                    flexShrink: 0,
                }}
            >
                <SearchIcon sx={{ color: 'primary.main', fontSize: 24, flexShrink: 0 }} />
                <InputBase
                    inputRef={inputRef}
                    fullWidth
                    placeholder="Search movies, TV series, anime…"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                            e.preventDefault();
                            onClose();
                        }
                    }}
                    inputProps={{ 'aria-label': 'Search movies, TV series, and anime' }}
                    sx={{
                        fontSize: { xs: '1rem', sm: '1.12rem' },
                        color: '#fff',
                        '& input::placeholder': { color: 'rgba(255,255,255,0.5)', opacity: 1 },
                    }}
                />
                {loading && <CircularProgress size={18} color="primary" />}
                {query && !loading && (
                    <IconButton size="small" aria-label="Clear search" onClick={() => setQuery('')} sx={{ color: 'text.secondary' }}>
                        <CloseIcon fontSize="small" />
                    </IconButton>
                )}
                {trimmed && (
                    <Button
                        type="submit"
                        size="small"
                        variant="contained"
                        sx={{
                            px: 2,
                            py: 0.55,
                            bgcolor: '#ffffff',
                            color: '#06070a',
                            fontWeight: 700,
                            flexShrink: 0,
                            '&:hover': { bgcolor: 'rgba(255,255,255,0.88)' },
                        }}
                    >
                        Search
                    </Button>
                )}
                <Button
                    size="small"
                    color="inherit"
                    onClick={onClose}
                    sx={{
                        minWidth: 0,
                        px: 1.25,
                        py: 0.35,
                        fontSize: '0.75rem',
                        color: 'text.secondary',
                        bgcolor: 'rgba(255,255,255,0.06)',
                        borderRadius: 1.5,
                        '&:hover': { bgcolor: 'rgba(255,255,255,0.12)', color: '#fff' },
                    }}
                >
                    ESC
                </Button>
            </Box>

            {/* Body: live results or quick suggestions */}
            <Box sx={{ overflowY: 'auto', flexGrow: 1, p: 1.5 }}>
                {trimmed ? (
                    loading && results.length === 0 ? (
                        <Box sx={{ display: 'grid', placeItems: 'center', py: 8 }}>
                            <CircularProgress size={28} color="primary" />
                        </Box>
                    ) : results.length > 0 ? (
                        <>
                            <List disablePadding>
                                {results.map(item => (
                                    <ResultRow key={mediaKey(item)} item={item} onSelect={goTo} />
                                ))}
                            </List>
                            {totalResults > results.length && (
                                <>
                                    <Divider sx={{ my: 1.5 }} />
                                    <Box sx={{ textAlign: 'center', pb: 0.5 }}>
                                        <Button
                                            color="inherit"
                                            endIcon={<ArrowForwardRoundedIcon />}
                                            onClick={() => goTo(`/search?q=${encodeURIComponent(trimmed)}`)}
                                            sx={{
                                                color: '#fff',
                                                bgcolor: 'rgba(255,255,255,0.08)',
                                                '&:hover': { bgcolor: 'rgba(255,255,255,0.16)' },
                                            }}
                                        >
                                            See all {totalResults.toLocaleString()} results for “{trimmed}”
                                        </Button>
                                    </Box>
                                </>
                            )}
                        </>
                    ) : (
                        <Box sx={{ textAlign: 'center', py: 7, px: 2 }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 0.5 }}>
                                No results for “{trimmed}”
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Try checking your spelling or searching for another movie, series, or anime.
                            </Typography>
                        </Box>
                    )
                ) : (
                    <Stack spacing={2.5} sx={{ p: 0.5 }}>
                        {store.recent.length > 0 && (
                            <Box>
                                <Stack direction="row" spacing={0.75} alignItems="center" sx={{ px: 1, mb: 1, color: 'text.secondary' }}>
                                    <HistoryRoundedIcon sx={{ fontSize: 16 }} />
                                    <Typography variant="caption" sx={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                                        Recently viewed
                                    </Typography>
                                </Stack>
                                <List disablePadding>
                                    {store.recent.slice(0, 3).map(item => (
                                        <ResultRow key={mediaKey(item)} item={item} onSelect={goTo} />
                                    ))}
                                </List>
                            </Box>
                        )}

                        {trending.length > 0 && (
                            <Box>
                                <Stack direction="row" spacing={0.75} alignItems="center" sx={{ px: 1, mb: 1, color: 'text.secondary' }}>
                                    <TrendingUpRoundedIcon sx={{ fontSize: 16, color: 'primary.main' }} />
                                    <Typography variant="caption" sx={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                                        Trending right now
                                    </Typography>
                                </Stack>
                                <List disablePadding>
                                    {trending.map(item => (
                                        <ResultRow key={mediaKey(item)} item={item} onSelect={goTo} />
                                    ))}
                                </List>
                            </Box>
                        )}
                    </Stack>
                )}
            </Box>
        </Dialog>
    );
}

export default observer(SearchDialog);
