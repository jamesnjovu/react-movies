import { Box, Button, Chip, CircularProgress, Dialog, IconButton, Stack, Tooltip, Typography } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import FullscreenIcon from "@mui/icons-material/Fullscreen";
import FullscreenExitIcon from "@mui/icons-material/FullscreenExit";
import SkipPreviousRoundedIcon from "@mui/icons-material/SkipPreviousRounded";
import SkipNextRoundedIcon from "@mui/icons-material/SkipNextRounded";
import LiveTvRoundedIcon from "@mui/icons-material/LiveTvRounded";
import { useCallback, useEffect, useRef, useState } from "react";

// Full-screen cinema stream player backed by the Cloudflare Worker's /stream/movie endpoints.
export default function StreamPlayerDialog({
    open,
    onClose,
    src,
    title,
    subtitle,
    onPrev,
    onNext,
    hasPrev = false,
    hasNext = false,
}) {
    const [loading, setLoading] = useState(true);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const shellRef = useRef(null);

    useEffect(() => {
        if (open && src) setLoading(true);
    }, [open, src]);

    useEffect(() => {
        const onChange = () => {
            setIsFullscreen(Boolean(document.fullscreenElement || document.webkitFullscreenElement));
        };
        document.addEventListener('fullscreenchange', onChange);
        document.addEventListener('webkitfullscreenchange', onChange);
        return () => {
            document.removeEventListener('fullscreenchange', onChange);
            document.removeEventListener('webkitfullscreenchange', onChange);
        };
    }, []);

    const exitFullscreen = useCallback(() => {
        if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
        else if (document.webkitFullscreenElement) document.webkitExitFullscreen?.();
    }, []);

    const toggleFullscreen = useCallback(() => {
        if (document.fullscreenElement || document.webkitFullscreenElement) {
            exitFullscreen();
            return;
        }
        const el = shellRef.current;
        if (!el) return;
        if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
    }, [exitFullscreen]);

    const handleClose = useCallback(() => {
        exitFullscreen();
        onClose();
    }, [exitFullscreen, onClose]);

    const fullscreenLabel = isFullscreen ? 'Exit full screen' : 'Full screen';

    return (
        <Dialog
            open={open}
            onClose={handleClose}
            fullScreen
            PaperProps={{
                ref: shellRef,
                sx: {
                    bgcolor: '#000',
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                },
            }}
        >
            {!isFullscreen && (
                <Stack
                    direction="row"
                    alignItems="center"
                    spacing={1.5}
                    sx={{
                        px: { xs: 2, sm: 3 },
                        py: 1.25,
                        bgcolor: 'rgba(10, 12, 18, 0.94)',
                        borderBottom: '1px solid rgba(255,255,255,0.08)',
                        flexShrink: 0,
                    }}
                >
                    <LiveTvRoundedIcon sx={{ color: 'primary.main', fontSize: 22, flexShrink: 0 }} />
                    <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                        <Stack direction="row" spacing={1} alignItems="center">
                            <Typography variant="subtitle1" noWrap sx={{ fontWeight: 700, color: '#fff' }}>
                                {title}
                            </Typography>
                            {subtitle && (
                                <Chip
                                    label={subtitle}
                                    size="small"
                                    sx={{
                                        height: 22,
                                        fontSize: '0.74rem',
                                        fontWeight: 600,
                                        bgcolor: 'rgba(255,255,255,0.1)',
                                        color: 'rgba(255,255,255,0.9)',
                                    }}
                                />
                            )}
                        </Stack>
                    </Box>

                    {(onPrev || onNext) && (
                        <Stack direction="row" spacing={0.75} sx={{ display: { xs: 'none', sm: 'flex' } }}>
                            <Button
                                size="small"
                                color="inherit"
                                startIcon={<SkipPreviousRoundedIcon />}
                                disabled={!hasPrev}
                                onClick={onPrev}
                                sx={{
                                    px: 1.5,
                                    bgcolor: 'rgba(255,255,255,0.08)',
                                    '&:hover': { bgcolor: 'rgba(255,255,255,0.16)' },
                                }}
                            >
                                Prev
                            </Button>
                            <Button
                                size="small"
                                color="inherit"
                                endIcon={<SkipNextRoundedIcon />}
                                disabled={!hasNext}
                                onClick={onNext}
                                sx={{
                                    px: 1.5,
                                    bgcolor: 'rgba(255,255,255,0.08)',
                                    '&:hover': { bgcolor: 'rgba(255,255,255,0.16)' },
                                }}
                            >
                                Next
                            </Button>
                        </Stack>
                    )}

                    <Tooltip title={fullscreenLabel}>
                        <IconButton
                            aria-label={fullscreenLabel}
                            onClick={toggleFullscreen}
                            sx={{
                                color: 'rgba(255,255,255,0.85)',
                                '&:hover': { bgcolor: 'rgba(255,255,255,0.12)', color: '#fff' },
                            }}
                        >
                            {isFullscreen ? <FullscreenExitIcon /> : <FullscreenIcon />}
                        </IconButton>
                    </Tooltip>

                    <Tooltip title="Close player">
                        <IconButton
                            aria-label="Close player"
                            onClick={handleClose}
                            sx={{
                                color: 'rgba(255,255,255,0.85)',
                                '&:hover': { bgcolor: 'rgba(255,255,255,0.12)', color: '#fff' },
                            }}
                        >
                            <CloseIcon />
                        </IconButton>
                    </Tooltip>
                </Stack>
            )}

            <Box sx={{ position: 'relative', flexGrow: 1, width: '100%', bgcolor: '#000' }}>
                {open && src ? (
                    <>
                        {loading && (
                            <Box
                                sx={{
                                    position: 'absolute',
                                    inset: 0,
                                    display: 'grid',
                                    placeItems: 'center',
                                    zIndex: 1,
                                    pointerEvents: 'none',
                                }}
                            >
                                <CircularProgress color="primary" />
                            </Box>
                        )}
                        <Box
                            key={src}
                            component="iframe"
                            title={subtitle ? `${title} - ${subtitle}` : title}
                            src={src}
                            width="100%"
                            height="100%"
                            frameBorder="0"
                            allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
                            allowFullScreen
                            referrerPolicy="no-referrer"
                            onLoad={() => setLoading(false)}
                            sx={{
                                position: 'absolute',
                                inset: 0,
                                width: '100%',
                                height: '100%',
                                border: 0,
                            }}
                        />
                    </>
                ) : (
                    <Typography
                        sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}
                        color="text.secondary"
                    >
                        Stream player unavailable. Configure REACT_APP_TMDB_PROXY_URL to enable streaming.
                    </Typography>
                )}
            </Box>
        </Dialog>
    );
}
