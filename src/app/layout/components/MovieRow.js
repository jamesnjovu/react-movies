import { Box, Button, IconButton, Stack, Typography } from "@mui/material";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import { mediaKey } from "../../utils/media";
import MovieCard, { MovieCardSkeleton } from "./MovieCard";

const COLUMNS_BY_VARIANT = {
    poster: { xs: '42%', sm: '26%', md: '17.5%', lg: '14%' },
    backdrop: { xs: '80%', sm: '46%', md: '31%', lg: '23.5%' },
    ranked: { xs: '56%', sm: '34%', md: '23%', lg: '18.5%' },
};

const paddleSx = (side) => ({
    display: { xs: 'none', md: 'flex' },
    position: 'absolute',
    top: 0,
    bottom: 24,
    [side]: -8,
    width: 56,
    zIndex: 3,
    alignItems: 'center',
    justifyContent: 'center',
    background: side === 'left'
        ? 'linear-gradient(90deg, rgba(6,7,10,0.94) 0%, rgba(6,7,10,0.55) 60%, transparent 100%)'
        : 'linear-gradient(270deg, rgba(6,7,10,0.94) 0%, rgba(6,7,10,0.55) 60%, transparent 100%)',
    opacity: 0,
    pointerEvents: 'none',
    transition: 'opacity .22s ease',
});

// A horizontally scrolling streaming rail. Pass `items` to render cards (with optional
// `variant`: 'poster' | 'backdrop' | 'ranked'), or custom `children` (e.g. cast cards).
export default function MovieRow({ title, items, loading, seeAllTo, children, action, variant = 'poster' }) {
    const scroller = useRef(null);
    const [canLeft, setCanLeft] = useState(false);
    const [canRight, setCanRight] = useState(false);

    const updateEdges = useCallback(() => {
        const el = scroller.current;
        if (!el) return;
        setCanLeft(el.scrollLeft > 12);
        setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 12);
    }, []);

    useEffect(() => {
        const el = scroller.current;
        if (!el) return undefined;
        updateEdges();
        if (typeof ResizeObserver === 'undefined') return undefined;
        const ro = new ResizeObserver(updateEdges);
        ro.observe(el);
        return () => ro.disconnect();
    }, [updateEdges, items, loading, children]);

    const scroll = (dir) => {
        const el = scroller.current;
        if (el) el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: 'smooth' });
    };

    if (!loading && !children && (!items || items.length === 0)) return null;

    const visibleItems = variant === 'ranked' ? (items || []).slice(0, 10) : items;
    const skeletonCount = variant === 'backdrop' ? 5 : 8;

    return (
        <Box
            component="section"
            sx={{
                my: { xs: 3.5, md: 5 },
                position: 'relative',
                '&:hover .row-paddle, &:focus-within .row-paddle': { opacity: 1 },
            }}
        >
            <Stack direction="row" alignItems="baseline" spacing={1.5} sx={{ mb: 1.75 }}>
                <Typography
                    variant="h5"
                    component="h2"
                    sx={{
                        fontWeight: 800,
                        fontSize: { xs: '1.18rem', md: '1.38rem' },
                        letterSpacing: '-0.02em',
                    }}
                >
                    {title}
                </Typography>
                {seeAllTo && (
                    <Button
                        component={RouterLink}
                        to={seeAllTo}
                        size="small"
                        endIcon={<ChevronRightIcon sx={{ fontSize: '1rem !important', transition: 'transform .2s' }} />}
                        sx={{
                            px: 1,
                            py: 0.25,
                            minWidth: 0,
                            fontSize: '0.82rem',
                            color: 'text.secondary',
                            '&:hover': {
                                color: '#fff',
                                bgcolor: 'transparent',
                                '& .MuiButton-endIcon': { transform: 'translateX(3px)' },
                            },
                        }}
                    >
                        Explore all
                    </Button>
                )}
                <Box sx={{ flexGrow: 1 }} />
                {action}
            </Stack>

            <Box sx={{ position: 'relative' }}>
                {canLeft && (
                    <Box className="row-paddle" sx={paddleSx('left')}>
                        <IconButton
                            aria-label={`Scroll ${title} left`}
                            onClick={() => scroll(-1)}
                            sx={{
                                pointerEvents: 'auto',
                                bgcolor: 'rgba(17, 19, 27, 0.85)',
                                backdropFilter: 'blur(10px)',
                                border: '1px solid rgba(255,255,255,0.18)',
                                color: '#fff',
                                '&:hover': { bgcolor: 'primary.main', borderColor: 'primary.main' },
                            }}
                        >
                            <ChevronLeftIcon />
                        </IconButton>
                    </Box>
                )}

                {canRight && (
                    <Box className="row-paddle" sx={paddleSx('right')}>
                        <IconButton
                            aria-label={`Scroll ${title} right`}
                            onClick={() => scroll(1)}
                            sx={{
                                pointerEvents: 'auto',
                                bgcolor: 'rgba(17, 19, 27, 0.85)',
                                backdropFilter: 'blur(10px)',
                                border: '1px solid rgba(255,255,255,0.18)',
                                color: '#fff',
                                '&:hover': { bgcolor: 'primary.main', borderColor: 'primary.main' },
                            }}
                        >
                            <ChevronRightIcon />
                        </IconButton>
                    </Box>
                )}

                <Box
                    ref={scroller}
                    onScroll={updateEdges}
                    sx={{
                        display: 'grid',
                        gridAutoFlow: 'column',
                        gridAutoColumns: children ? COLUMNS_BY_VARIANT.poster : (COLUMNS_BY_VARIANT[variant] || COLUMNS_BY_VARIANT.poster),
                        gap: { xs: 1.5, md: 2 },
                        overflowX: 'auto',
                        scrollSnapType: 'x mandatory',
                        pb: 1.5,
                        pt: 0.75,
                        px: 0.25,
                        '& > *': { scrollSnapAlign: 'start' },
                        scrollbarWidth: 'none',
                        '&::-webkit-scrollbar': { display: 'none' },
                    }}
                >
                    {children || (loading
                        ? Array.from({ length: skeletonCount }, (_, i) => <MovieCardSkeleton key={i} variant={variant} />)
                        : visibleItems.map((movie, idx) => (
                            <MovieCard
                                key={mediaKey(movie)}
                                movie={movie}
                                variant={variant}
                                rank={variant === 'ranked' ? idx + 1 : undefined}
                            />
                        )))}
                </Box>
            </Box>
        </Box>
    );
}
