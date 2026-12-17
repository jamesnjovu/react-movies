import { Box, Button, Chip, CircularProgress, Dialog, IconButton, Stack, Typography } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import SkipPreviousRoundedIcon from "@mui/icons-material/SkipPreviousRounded";
import SkipNextRoundedIcon from "@mui/icons-material/SkipNextRounded";
import LiveTvRoundedIcon from "@mui/icons-material/LiveTvRounded";
import { useEffect, useState } from "react";

// Embedded cinema stream player backed by the Cloudflare Worker's /stream/movie endpoints.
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

    useEffect(() => {
        if (open && src) setLoading(true);
    }, [open, src]);

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth="lg"
            fullWidth
            PaperProps={{
                sx: {
                    bgcolor: '#06070a',
                    borderRadius: 3,
                    overflow: 'hidden',
                    border: '1px solid rgba(255,255,255,0.12)',
                    boxShadow: '0 28px 80px rgba(0,0,0,0.85)',
                },
            }}
        >
            <Stack
                direction="row"
                alignItems="center"
                spacing={1.5}
                sx={{
                    px: 2.5,
                    py: 1.5,
                    bgcolor: 'rgba(17, 19, 27, 0.92)',
                    borderBottom: '1px solid rgba(255,255,255,0.08)',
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

                <IconButton
                    aria-label="Close player"
                    onClick={onClose}
                    sx={{
                        color: 'rgba(255,255,255,0.8)',
                        '&:hover': { bgcolor: 'rgba(255,255,255,0.12)', color: '#fff' },
                    }}
                >
                    <CloseIcon />
                </IconButton>
            </Stack>

            <Box sx={{ position: 'relative', aspectRatio: '16 / 9', bgcolor: '#000' }}>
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
