import {
    Box, Button, Chip, CircularProgress, Dialog, IconButton, Menu, MenuItem, Slider, Stack, Tooltip, Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import PauseRoundedIcon from "@mui/icons-material/PauseRounded";
import Replay10RoundedIcon from "@mui/icons-material/Replay10Rounded";
import Forward10RoundedIcon from "@mui/icons-material/Forward10Rounded";
import RestartAltRoundedIcon from "@mui/icons-material/RestartAltRounded";
import VolumeUpRoundedIcon from "@mui/icons-material/VolumeUpRounded";
import VolumeOffRoundedIcon from "@mui/icons-material/VolumeOffRounded";
import SpeedRoundedIcon from "@mui/icons-material/SpeedRounded";
import DnsRoundedIcon from "@mui/icons-material/DnsRounded";
import ClosedCaptionRoundedIcon from "@mui/icons-material/ClosedCaptionRounded";
import ShieldRoundedIcon from "@mui/icons-material/ShieldRounded";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import FullscreenIcon from "@mui/icons-material/Fullscreen";
import FullscreenExitIcon from "@mui/icons-material/FullscreenExit";
import SkipPreviousRoundedIcon from "@mui/icons-material/SkipPreviousRounded";
import SkipNextRoundedIcon from "@mui/icons-material/SkipNextRounded";
import LiveTvRoundedIcon from "@mui/icons-material/LiveTvRounded";
import CheckIcon from "@mui/icons-material/Check";
import { useCallback, useEffect, useRef, useState } from "react";

const SPEEDS = [0.5, 1, 1.25, 1.5, 2];
const DEFAULT_PROVIDERS = ['vega', 'nebula', 'sirius', 'solis'];

const formatTime = (sec) => {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const total = Math.floor(sec);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
};

const iconBtnSx = {
    color: 'rgba(255,255,255,0.88)',
    '&:hover': { bgcolor: 'rgba(255,255,255,0.12)', color: '#fff' },
};

// Full-screen cinema stream player backed by the Cloudflare Worker's /stream/movie endpoints
// and controlled via the player's postMessage API.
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
    const shellRef = useRef(null);
    const iframeRef = useRef(null);
    const hideTimerRef = useRef(null);
    const userPausedRef = useRef(false);
    const hasPlayedRef = useRef(false);

    const [loading, setLoading] = useState(true);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [controlsVisible, setControlsVisible] = useState(true);
    const [blockPopups, setBlockPopups] = useState(true);

    // Player state synced via postMessage getState + optimistic local updates
    const [playing, setPlaying] = useState(true);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [volume, setVolume] = useState(1);
    const [muted, setMuted] = useState(false);
    const [speed, setSpeed] = useState(1);
    const [provider, setProvider] = useState('auto');
    const [providers, setProviders] = useState(DEFAULT_PROVIDERS);
    const [subtitles, setSubtitles] = useState([]);
    const [subtitleIndex, setSubtitleIndex] = useState(0);

    // Menus
    const [speedAnchor, setSpeedAnchor] = useState(null);
    const [serverAnchor, setServerAnchor] = useState(null);
    const [subAnchor, setSubAnchor] = useState(null);

    const sendCommand = useCallback((payload) => {
        const win = iframeRef.current?.contentWindow;
        if (win) win.postMessage(payload, '*');
    }, []);

    useEffect(() => {
        if (open && src) {
            setLoading(true);
            setPlaying(true);
            setCurrentTime(0);
            setDuration(0);
            userPausedRef.current = false;
            hasPlayedRef.current = false;
        }
    }, [open, src]);

    // Track browser fullscreen state
    useEffect(() => {
        const onChange = () => {
            setIsFullscreen(Boolean(document.fullscreenElement || document.webkitFullscreenElement));
            setControlsVisible(true);
        };
        document.addEventListener('fullscreenchange', onChange);
        document.addEventListener('webkitfullscreenchange', onChange);
        return () => {
            document.removeEventListener('fullscreenchange', onChange);
            document.removeEventListener('webkitfullscreenchange', onChange);
        };
    }, []);

    // Listen for player state messages & poll getState while open
    useEffect(() => {
        if (!open || !src) return undefined;

        const onMessage = (e) => {
            if (e.source !== iframeRef.current?.contentWindow) return;
            let data = e.data;
            if (typeof data === 'string') {
                try {
                    data = JSON.parse(data);
                } catch (_e) {
                    return;
                }
            }
            if (!data || typeof data !== 'object') return;
            const state = data.state && typeof data.state === 'object' ? data.state : data;

            if (typeof state.playing === 'boolean') {
                setPlaying(state.playing);
                if (state.playing) hasPlayedRef.current = true;
            } else if (typeof state.paused === 'boolean') {
                setPlaying(!state.paused);
                if (!state.paused) hasPlayedRef.current = true;
            }

            // If the player announces ready/loaded or is still paused before initial playback starts, trigger play.
            const evt = data.event || data.type;
            if (!userPausedRef.current && !hasPlayedRef.current && (
                evt === 'ready' || evt === 'loaded' || evt === 'canplay'
                || state.paused === true || state.playing === false
            )) {
                sendCommand({ action: 'play' });
            }

            const t = state.currentTime ?? state.time;
            if (typeof t === 'number' && Number.isFinite(t)) setCurrentTime(t);
            if (typeof state.duration === 'number' && Number.isFinite(state.duration)) setDuration(state.duration);
            if (typeof state.volume === 'number' && Number.isFinite(state.volume)) setVolume(state.volume);
            if (typeof state.muted === 'boolean') setMuted(state.muted);

            const rate = state.speed ?? state.playbackRate;
            if (typeof rate === 'number' && Number.isFinite(rate)) setSpeed(rate);

            const activeProv = state.provider ?? state.server;
            if (typeof activeProv === 'string' && activeProv) setProvider(activeProv);
            if (Array.isArray(state.providers) && state.providers.length > 0) setProviders(state.providers);
            if (Array.isArray(state.subtitles)) setSubtitles(state.subtitles);
            if (typeof state.subtitleIndex === 'number') setSubtitleIndex(state.subtitleIndex);
        };

        window.addEventListener('message', onMessage);
        const poll = setInterval(() => sendCommand({ action: 'getState' }), 1000);
        return () => {
            window.removeEventListener('message', onMessage);
            clearInterval(poll);
        };
    }, [open, src, sendCommand]);

    // Auto-hide bottom controls in native fullscreen after 3s of pointer stillness
    const pokeControls = useCallback(() => {
        setControlsVisible(true);
        clearTimeout(hideTimerRef.current);
        if (isFullscreen) {
            hideTimerRef.current = setTimeout(() => setControlsVisible(false), 3000);
        }
    }, [isFullscreen]);

    useEffect(() => {
        if (!isFullscreen) {
            clearTimeout(hideTimerRef.current);
            setControlsVisible(true);
        } else {
            pokeControls();
        }
        return () => clearTimeout(hideTimerRef.current);
    }, [isFullscreen, pokeControls]);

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

    const togglePlay = useCallback(() => {
        const next = !playing;
        userPausedRef.current = !next;
        setPlaying(next);
        sendCommand({ action: next ? 'play' : 'pause' });
    }, [playing, sendCommand]);

    const restart = useCallback(() => {
        userPausedRef.current = false;
        setCurrentTime(0);
        setPlaying(true);
        sendCommand({ action: 'restart' });
        sendCommand({ action: 'play' });
    }, [sendCommand]);

    const seekBy = useCallback((seconds) => {
        setCurrentTime(t => Math.max(0, duration ? Math.min(duration, t + seconds) : t + seconds));
        sendCommand({ action: 'seekBy', seconds });
    }, [duration, sendCommand]);

    const handleSeek = useCallback((_e, value) => {
        const time = Number(value);
        setCurrentTime(time);
        sendCommand({ action: 'seek', time });
    }, [sendCommand]);

    const handleVolumeChange = useCallback((_e, value) => {
        const nextVol = Number(value);
        setVolume(nextVol);
        setMuted(nextVol === 0);
        sendCommand({ action: 'setVolume', volume: nextVol });
    }, [sendCommand]);

    const toggleMute = useCallback(() => {
        const nextMuted = !muted;
        setMuted(nextMuted);
        sendCommand({ action: 'setVolume', volume: nextMuted ? 0 : (volume || 0.8) });
    }, [muted, volume, sendCommand]);

    const chooseSpeed = (nextSpeed) => {
        setSpeed(nextSpeed);
        sendCommand({ action: 'setSpeed', speed: nextSpeed });
        setSpeedAnchor(null);
    };

    const chooseProvider = (nextProvider) => {
        setProvider(nextProvider);
        sendCommand({ action: 'setProvider', provider: nextProvider });
        setServerAnchor(null);
    };

    const chooseSubtitle = (index) => {
        setSubtitleIndex(index);
        sendCommand({ action: 'setSubtitle', index });
        setSubAnchor(null);
    };

    // Keyboard shortcuts while player is open
    useEffect(() => {
        if (!open) return undefined;
        const onKeyDown = (e) => {
            if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
            if (e.code === 'Space' || e.key === 'k' || e.key === 'K') {
                e.preventDefault();
                togglePlay();
            } else if (e.key === 'ArrowLeft' || e.key === 'j' || e.key === 'J') {
                e.preventDefault();
                seekBy(-10);
            } else if (e.key === 'ArrowRight' || e.key === 'l' || e.key === 'L') {
                e.preventDefault();
                seekBy(10);
            } else if (e.key === 'm' || e.key === 'M') {
                e.preventDefault();
                toggleMute();
            } else if (e.key === 'f' || e.key === 'F') {
                e.preventDefault();
                toggleFullscreen();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [open, togglePlay, seekBy, toggleMute, toggleFullscreen]);

    const fullscreenLabel = isFullscreen ? 'Exit full screen' : 'Full screen';
    const menuOpen = Boolean(speedAnchor || serverAnchor || subAnchor);
    const showBottomBar = !isFullscreen || controlsVisible || menuOpen;

    return (
        <Dialog
            open={open}
            onClose={handleClose}
            fullScreen
            PaperProps={{
                ref: shellRef,
                onMouseMove: pokeControls,
                sx: {
                    bgcolor: '#000',
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                },
            }}
        >
            {/* Top title bar — hidden in native fullscreen */}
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

                    <Tooltip title="Close player">
                        <IconButton aria-label="Close player" onClick={handleClose} sx={iconBtnSx}>
                            <CloseIcon />
                        </IconButton>
                    </Tooltip>
                </Stack>
            )}

            {/* Video iframe stage */}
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
                            key={`${src}:${blockPopups ? 'sb' : 'raw'}`}
                            component="iframe"
                            ref={iframeRef}
                            title={subtitle ? `${title} - ${subtitle}` : title}
                            src={src}
                            width="100%"
                            height="100%"
                            frameBorder="0"
                            sandbox={blockPopups ? 'allow-scripts allow-same-origin allow-forms allow-presentation' : undefined}
                            allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
                            allowFullScreen
                            referrerPolicy="no-referrer"
                            onLoad={() => {
                                setLoading(false);
                                sendCommand({ action: 'play' });
                                sendCommand({ action: 'getState' });
                                setTimeout(() => {
                                    if (!userPausedRef.current && !hasPlayedRef.current) {
                                        sendCommand({ action: 'play' });
                                    }
                                }, 800);
                            }}
                            sx={{
                                position: 'absolute',
                                inset: 0,
                                width: '100%',
                                height: '100%',
                                border: 0,
                                pointerEvents: blockPopups ? 'none' : 'auto',
                            }}
                        />
                        {/* Click shield: intercepts taps/clicks on iOS Safari & desktop so ad popups
                            inside the iframe can never trigger, while still toggling play/pause. */}
                        {blockPopups && (
                            <Box
                                role="button"
                                tabIndex={-1}
                                aria-label={playing ? 'Pause video' : 'Play video'}
                                onClick={() => {
                                    pokeControls();
                                    togglePlay();
                                }}
                                onDoubleClick={toggleFullscreen}
                                sx={{
                                    position: 'absolute',
                                    inset: 0,
                                    zIndex: 2,
                                    cursor: 'pointer',
                                    WebkitTapHighlightColor: 'transparent',
                                }}
                            />
                        )}
                    </>
                ) : (
                    <Typography
                        sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}
                        color="text.secondary"
                    >
                        Stream player unavailable. Configure REACT_APP_TMDB_PROXY_URL to enable streaming.
                    </Typography>
                )}

                {/* Custom bottom cinema control bar (postMessage API) */}
                {open && src && (
                    <Box
                        sx={{
                            position: isFullscreen ? 'absolute' : 'relative',
                            ...(isFullscreen && { left: 0, right: 0, bottom: 0, zIndex: 3 }),
                            display: isFullscreen ? 'block' : 'none',
                            px: { xs: 2, sm: 3 },
                            pt: 3,
                            pb: 1.5,
                            background: 'linear-gradient(0deg, rgba(6,7,10,0.92) 0%, rgba(6,7,10,0.6) 65%, transparent 100%)',
                            opacity: showBottomBar ? 1 : 0,
                            pointerEvents: showBottomBar ? 'auto' : 'none',
                            transition: 'opacity .25s ease',
                        }}
                    >
                        {duration > 0 && (
                            <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 0.5 }}>
                                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.85)', fontVariantNumeric: 'tabular-nums' }}>
                                    {formatTime(currentTime)}
                                </Typography>
                                <Slider
                                    size="small"
                                    min={0}
                                    max={duration}
                                    value={Math.min(currentTime, duration)}
                                    onChange={handleSeek}
                                    aria-label="Seek timeline"
                                    sx={{ color: 'primary.main', py: 0.5 }}
                                />
                                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.65)', fontVariantNumeric: 'tabular-nums' }}>
                                    {formatTime(duration)}
                                </Typography>
                            </Stack>
                        )}
                        <Stack direction="row" alignItems="center" spacing={0.5}>
                            <Tooltip title={playing ? 'Pause (Space)' : 'Play (Space)'}>
                                <IconButton aria-label={playing ? 'Pause' : 'Play'} onClick={togglePlay} sx={iconBtnSx}>
                                    {playing ? <PauseRoundedIcon /> : <PlayArrowRoundedIcon />}
                                </IconButton>
                            </Tooltip>
                            <Tooltip title="Restart">
                                <IconButton aria-label="Restart" onClick={restart} sx={iconBtnSx}>
                                    <RestartAltRoundedIcon />
                                </IconButton>
                            </Tooltip>
                            <Tooltip title="Back 10s">
                                <IconButton aria-label="Back 10 seconds" onClick={() => seekBy(-10)} sx={iconBtnSx}>
                                    <Replay10RoundedIcon />
                                </IconButton>
                            </Tooltip>
                            <Tooltip title="Forward 10s">
                                <IconButton aria-label="Forward 10 seconds" onClick={() => seekBy(10)} sx={iconBtnSx}>
                                    <Forward10RoundedIcon />
                                </IconButton>
                            </Tooltip>
                            <Tooltip title={muted ? 'Unmute (M)' : 'Mute (M)'}>
                                <IconButton aria-label={muted ? 'Unmute' : 'Mute'} onClick={toggleMute} sx={iconBtnSx}>
                                    {muted || volume === 0 ? <VolumeOffRoundedIcon /> : <VolumeUpRoundedIcon />}
                                </IconButton>
                            </Tooltip>
                            <Slider
                                size="small"
                                min={0}
                                max={1}
                                step={0.05}
                                value={muted ? 0 : volume}
                                onChange={handleVolumeChange}
                                aria-label="Volume"
                                sx={{ width: 84, mx: 1, color: '#fff', display: { xs: 'none', sm: 'block' } }}
                            />
                            <Box sx={{ flexGrow: 1 }} />
                            <Tooltip title={`Speed (${speed}×)`}>
                                <Button size="small" color="inherit" startIcon={<SpeedRoundedIcon />} onClick={(e) => setSpeedAnchor(e.currentTarget)} sx={{ minWidth: 0, px: 1.25 }}>
                                    {speed}×
                                </Button>
                            </Tooltip>
                            <Tooltip title={`Server (${provider})`}>
                                <IconButton aria-label="Select server" onClick={(e) => setServerAnchor(e.currentTarget)} sx={iconBtnSx}>
                                    <DnsRoundedIcon />
                                </IconButton>
                            </Tooltip>
                            <Tooltip title="Subtitles">
                                <IconButton aria-label="Subtitles" onClick={(e) => setSubAnchor(e.currentTarget)} sx={iconBtnSx}>
                                    <ClosedCaptionRoundedIcon />
                                </IconButton>
                            </Tooltip>
                            <Tooltip title={blockPopups ? 'Popup blocker: On (click to allow if a server fails to play)' : 'Popup blocker: Off'}>
                                <IconButton
                                    aria-label={blockPopups ? 'Popup blocker enabled' : 'Popup blocker disabled'}
                                    aria-pressed={blockPopups}
                                    onClick={() => setBlockPopups(b => !b)}
                                    sx={{ ...iconBtnSx, color: blockPopups ? '#4ade80' : 'rgba(255,255,255,0.55)' }}
                                >
                                    {blockPopups ? <ShieldRoundedIcon /> : <ShieldOutlinedIcon />}
                                </IconButton>
                            </Tooltip>
                            <Tooltip title={fullscreenLabel}>
                                <IconButton aria-label={fullscreenLabel} onClick={toggleFullscreen} sx={iconBtnSx}>
                                    <FullscreenExitIcon />
                                </IconButton>
                            </Tooltip>
                        </Stack>
                    </Box>
                )}
            </Box>

            {/* Docked bottom cinema control bar in non-fullscreen mode */}
            {open && src && !isFullscreen && (
                <Box
                    sx={{
                        px: { xs: 1.5, sm: 3 },
                        py: 1,
                        bgcolor: 'rgba(10, 12, 18, 0.96)',
                        borderTop: '1px solid rgba(255,255,255,0.08)',
                        flexShrink: 0,
                    }}
                >
                    {duration > 0 && (
                        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 0.5 }}>
                            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.85)', fontVariantNumeric: 'tabular-nums' }}>
                                {formatTime(currentTime)}
                            </Typography>
                            <Slider
                                size="small"
                                min={0}
                                max={duration}
                                value={Math.min(currentTime, duration)}
                                onChange={handleSeek}
                                aria-label="Seek timeline"
                                sx={{ color: 'primary.main', py: 0.5 }}
                            />
                            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.65)', fontVariantNumeric: 'tabular-nums' }}>
                                {formatTime(duration)}
                            </Typography>
                        </Stack>
                    )}

                    <Stack direction="row" alignItems="center" spacing={0.5}>
                        <Tooltip title={playing ? 'Pause (Space)' : 'Play (Space)'}>
                            <IconButton aria-label={playing ? 'Pause' : 'Play'} onClick={togglePlay} sx={iconBtnSx}>
                                {playing ? <PauseRoundedIcon /> : <PlayArrowRoundedIcon />}
                            </IconButton>
                        </Tooltip>
                        <Tooltip title="Restart">
                            <IconButton aria-label="Restart" onClick={restart} sx={iconBtnSx}>
                                <RestartAltRoundedIcon />
                            </IconButton>
                        </Tooltip>
                        <Tooltip title="Back 10s">
                            <IconButton aria-label="Back 10 seconds" onClick={() => seekBy(-10)} sx={iconBtnSx}>
                                <Replay10RoundedIcon />
                            </IconButton>
                        </Tooltip>
                        <Tooltip title="Forward 10s">
                            <IconButton aria-label="Forward 10 seconds" onClick={() => seekBy(10)} sx={iconBtnSx}>
                                <Forward10RoundedIcon />
                            </IconButton>
                        </Tooltip>
                        <Tooltip title={muted ? 'Unmute (M)' : 'Mute (M)'}>
                            <IconButton aria-label={muted ? 'Unmute' : 'Mute'} onClick={toggleMute} sx={iconBtnSx}>
                                {muted || volume === 0 ? <VolumeOffRoundedIcon /> : <VolumeUpRoundedIcon />}
                            </IconButton>
                        </Tooltip>
                        <Slider
                            size="small"
                            min={0}
                            max={1}
                            step={0.05}
                            value={muted ? 0 : volume}
                            onChange={handleVolumeChange}
                            aria-label="Volume"
                            sx={{ width: 90, mx: 1, color: '#fff', display: { xs: 'none', sm: 'block' } }}
                        />

                        <Box sx={{ flexGrow: 1 }} />

                        <Tooltip title={`Playback speed (${speed}×)`}>
                            <Button
                                size="small"
                                color="inherit"
                                startIcon={<SpeedRoundedIcon />}
                                onClick={(e) => setSpeedAnchor(e.currentTarget)}
                                sx={{ minWidth: 0, px: 1.25, color: 'rgba(255,255,255,0.88)' }}
                            >
                                {speed}×
                            </Button>
                        </Tooltip>
                        <Tooltip title={`Server: ${provider}`}>
                            <Button
                                size="small"
                                color="inherit"
                                startIcon={<DnsRoundedIcon />}
                                onClick={(e) => setServerAnchor(e.currentTarget)}
                                sx={{ minWidth: 0, px: 1.25, color: 'rgba(255,255,255,0.88)', textTransform: 'capitalize', display: { xs: 'none', sm: 'inline-flex' } }}
                            >
                                {provider}
                            </Button>
                        </Tooltip>
                        <Tooltip title="Subtitles">
                            <IconButton aria-label="Subtitles" onClick={(e) => setSubAnchor(e.currentTarget)} sx={iconBtnSx}>
                                <ClosedCaptionRoundedIcon />
                            </IconButton>
                        </Tooltip>
                        <Tooltip title={blockPopups ? 'Popup blocker: On (click to allow if a server fails to play)' : 'Popup blocker: Off'}>
                            <IconButton
                                aria-label={blockPopups ? 'Popup blocker enabled' : 'Popup blocker disabled'}
                                aria-pressed={blockPopups}
                                onClick={() => setBlockPopups(b => !b)}
                                sx={{ ...iconBtnSx, color: blockPopups ? '#4ade80' : 'rgba(255,255,255,0.55)' }}
                            >
                                {blockPopups ? <ShieldRoundedIcon /> : <ShieldOutlinedIcon />}
                            </IconButton>
                        </Tooltip>
                        <Tooltip title={fullscreenLabel}>
                            <IconButton aria-label={fullscreenLabel} onClick={toggleFullscreen} sx={iconBtnSx}>
                                <FullscreenIcon />
                            </IconButton>
                        </Tooltip>
                    </Stack>
                </Box>
            )}

            {/* Playback speed menu */}
            <Menu
                anchorEl={speedAnchor}
                open={Boolean(speedAnchor)}
                onClose={() => setSpeedAnchor(null)}
                container={() => shellRef.current}
            >
                {SPEEDS.map(rate => (
                    <MenuItem key={rate} selected={rate === speed} onClick={() => chooseSpeed(rate)}>
                        <Box sx={{ flexGrow: 1, mr: 2 }}>{rate}×</Box>
                        {rate === speed && <CheckIcon fontSize="small" color="primary" />}
                    </MenuItem>
                ))}
            </Menu>

            {/* Server / provider menu */}
            <Menu
                anchorEl={serverAnchor}
                open={Boolean(serverAnchor)}
                onClose={() => setServerAnchor(null)}
                container={() => shellRef.current}
            >
                {providers.map(name => (
                    <MenuItem key={name} selected={name === provider} onClick={() => chooseProvider(name)} sx={{ textTransform: 'capitalize' }}>
                        <Box sx={{ flexGrow: 1, mr: 2 }}>{name}</Box>
                        {name === provider && <CheckIcon fontSize="small" color="primary" />}
                    </MenuItem>
                ))}
            </Menu>

            {/* Subtitles menu */}
            <Menu
                anchorEl={subAnchor}
                open={Boolean(subAnchor)}
                onClose={() => setSubAnchor(null)}
                container={() => shellRef.current}
            >
                <MenuItem selected={subtitleIndex === -1} onClick={() => chooseSubtitle(-1)}>
                    <Box sx={{ flexGrow: 1, mr: 2 }}>Off</Box>
                    {subtitleIndex === -1 && <CheckIcon fontSize="small" color="primary" />}
                </MenuItem>
                {(subtitles.length > 0
                    ? subtitles.map((sub, idx) => ({ index: idx, label: sub.label || sub.lang || `Track ${idx + 1}` }))
                    : [{ index: 0, label: 'Default (Track 1)' }, { index: 1, label: 'Track 2' }]
                ).map(item => (
                    <MenuItem key={item.index} selected={subtitleIndex === item.index} onClick={() => chooseSubtitle(item.index)}>
                        <Box sx={{ flexGrow: 1, mr: 2 }}>{item.label}</Box>
                        {subtitleIndex === item.index && <CheckIcon fontSize="small" color="primary" />}
                    </MenuItem>
                ))}
            </Menu>
        </Dialog>
    );
}
