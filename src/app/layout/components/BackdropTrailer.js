import { Box, Fade, IconButton, Stack, Tooltip, useMediaQuery } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import VolumeOffIcon from "@mui/icons-material/VolumeOff";
import VolumeUpIcon from "@mui/icons-material/VolumeUp";
import PauseIcon from "@mui/icons-material/Pause";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import { useCallback, useEffect, useRef, useState } from "react";

const YOUTUBE_ORIGIN = 'https://www.youtube-nocookie.com';
// Wait this long after the player loads before fading in, so YouTube's own
// loading screen is never visible.
const REVEAL_DELAY_MS = 1500;
// Extra zoom so YouTube's title bar and corner branding are cropped off.
const OVERSCAN = 1.15;
const VIEW_THRESHOLD = 0.25;
const HANDSHAKE_INTERVAL_MS = 250;
const HANDSHAKE_ATTEMPTS = 20;

// Matches the round icon buttons in the movie hero.
const controlSx = {
    border: '1px solid rgba(255,255,255,.22)',
    bgcolor: 'rgba(6,7,10,.55)',
    backdropFilter: 'blur(12px)',
    color: '#fff',
    '&:hover': { bgcolor: 'rgba(6,7,10,.82)' },
};

const embedUrl = (key) => {
    const params = new URLSearchParams({
        autoplay: '1',
        mute: '1',
        controls: '0',
        loop: '1',
        playlist: key,
        rel: '0',
        modestbranding: '1',
        playsinline: '1',
        disablekb: '1',
        iv_load_policy: '3',
        enablejsapi: '1',
        origin: window.location.origin,
    });
    return `${YOUTUBE_ORIGIN}/embed/${encodeURIComponent(key)}?${params.toString()}`;
};

// Size of a 16:9 box that covers `width` x `height`, like `object-fit: cover`.
const coverSize = ({ width, height }) => {
    const ratio = 16 / 9;
    const w = Math.max(width, height * ratio);
    return { width: Math.ceil(w * OVERSCAN), height: Math.ceil((w / ratio) * OVERSCAN) };
};

function TrailerPreview({ videoKey, title, paused }) {
    const containerRef = useRef(null);
    const iframeRef = useRef(null);
    const [size, setSize] = useState(null);
    const [loaded, setLoaded] = useState(false);
    const [playingConfirmed, setPlayingConfirmed] = useState(false);
    const [visible, setVisible] = useState(false);
    const [muted, setMuted] = useState(true);
    const [userPaused, setUserPaused] = useState(false);
    const [inView, setInView] = useState(true);
    const [failed, setFailed] = useState(false);

    // Keep the iframe covering the hero as it resizes.
    useEffect(() => {
        const el = containerRef.current;
        if (!el) return undefined;
        // Purely decorative: keep keyboard focus out of the embedded player.
        el.setAttribute('inert', '');
        const measure = () => {
            const rect = el.getBoundingClientRect();
            setSize(prev => (prev && prev.width === rect.width && prev.height === rect.height
                ? prev
                : { width: rect.width, height: rect.height }));
        };
        measure();
        if (typeof ResizeObserver === 'undefined') return undefined;
        const observer = new ResizeObserver(measure);
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    // Pause while the hero is scrolled out of view.
    useEffect(() => {
        const el = containerRef.current;
        if (!el || typeof IntersectionObserver === 'undefined') return undefined;
        const observer = new IntersectionObserver(
            ([entry]) => setInView(entry.intersectionRatio >= VIEW_THRESHOLD),
            { threshold: VIEW_THRESHOLD },
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    // Fade in a little after YouTube confirms playback has actually started.
    useEffect(() => {
        if (!playingConfirmed) return undefined;
        const t = setTimeout(() => setVisible(true), REVEAL_DELAY_MS);
        return () => clearTimeout(t);
    }, [playingConfirmed]);

    // Opening the full trailer mutes the preview.
    useEffect(() => {
        if (paused) setMuted(true);
    }, [paused]);

    // Talks to the player without loading the YouTube IFrame API script.
    const post = useCallback((message) => {
        const win = iframeRef.current?.contentWindow;
        if (win) win.postMessage(JSON.stringify(message), YOUTUBE_ORIGIN);
    }, []);
    const command = useCallback((func) => post({ event: 'command', func, args: [] }), [post]);

    // Subscribe to player events (the same handshake the IFrame API uses) so a
    // trailer that cannot be embedded is hidden instead of showing an error.
    useEffect(() => {
        if (!loaded) return undefined;
        let attempts = 0;
        const timer = setInterval(() => {
            attempts += 1;
            if (attempts >= HANDSHAKE_ATTEMPTS) clearInterval(timer);
            post({ event: 'listening', id: videoKey, channel: 'widget' });
        }, HANDSHAKE_INTERVAL_MS);
        const onMessage = (e) => {
            if (e.origin !== YOUTUBE_ORIGIN || e.source !== iframeRef.current?.contentWindow) return;
            clearInterval(timer);
            let data = e.data;
            try {
                if (typeof data === 'string') data = JSON.parse(data);
            } catch (_e) {
                return;
            }
            if (data?.event === 'onError') setFailed(true);
            if (
                (data?.event === 'onStateChange' && data?.info === 1)
                || (data?.event === 'infoDelivery' && data?.info?.playerState === 1)
            ) {
                setPlayingConfirmed(true);
            }
        };
        window.addEventListener('message', onMessage);
        post({ event: 'listening', id: videoKey, channel: 'widget' });
        return () => {
            clearInterval(timer);
            window.removeEventListener('message', onMessage);
        };
    }, [loaded, videoKey, post]);

    const shown = playingConfirmed && visible && !failed;
    const playing = inView && !paused && !userPaused;

    // Commands are only sent once the preview is shown: by then the player is
    // ready to receive them. Until then it simply autoplays muted.
    useEffect(() => {
        if (shown) command(playing ? 'playVideo' : 'pauseVideo');
    }, [shown, playing, command]);

    useEffect(() => {
        if (shown) command(muted ? 'mute' : 'unMute');
    }, [shown, muted, command]);

    const cover = size && coverSize(size);
    const muteLabel = muted ? 'Unmute trailer preview' : 'Mute trailer preview';
    const pauseLabel = userPaused ? 'Play trailer preview' : 'Pause trailer preview';

    return (
        <>
            <Box
                ref={containerRef}
                aria-hidden="true"
                sx={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: 0,
                    overflow: 'hidden',
                    contain: 'layout paint',
                    clipPath: 'inset(0)',
                    pointerEvents: 'none',
                    opacity: shown ? 1 : 0,
                    transition: 'opacity 1s ease',
                }}
            >
                {cover && (
                    <Box
                        component="iframe"
                        ref={iframeRef}
                        src={embedUrl(videoKey)}
                        title={`${title} trailer preview`}
                        allow="autoplay; encrypted-media"
                        referrerPolicy="strict-origin-when-cross-origin"
                        tabIndex={-1}
                        onLoad={() => setLoaded(true)}
                        sx={{
                            position: 'absolute',
                            top: '50%',
                            left: '50%',
                            width: cover.width,
                            height: cover.height,
                            transform: 'translate(-50%, -50%)',
                            border: 0,
                            pointerEvents: 'none',
                        }}
                    />
                )}
            </Box>
            <Fade in={shown} unmountOnExit>
                <Stack
                    direction="row"
                    spacing={1}
                    sx={{ position: 'absolute', right: 48, bottom: 20, zIndex: 3 }}
                >
                    <Tooltip title={muteLabel}>
                        <IconButton aria-label={muteLabel} onClick={() => setMuted(m => !m)} sx={controlSx}>
                            {muted ? <VolumeOffIcon /> : <VolumeUpIcon />}
                        </IconButton>
                    </Tooltip>
                    <Tooltip title={pauseLabel}>
                        <IconButton aria-label={pauseLabel} onClick={() => setUserPaused(p => !p)} sx={controlSx}>
                            {userPaused ? <PlayArrowIcon /> : <PauseIcon />}
                        </IconButton>
                    </Tooltip>
                </Stack>
            </Fade>
        </>
    );
}

// A muted trailer that autoplays behind the movie hero on larger screens. The
// backdrop image underneath stays as the fallback. Render it between the backdrop
// image and the hero's gradient overlay.
export default function BackdropTrailer({ video, title, paused = false }) {
    const theme = useTheme();
    const isDesktop = useMediaQuery(theme.breakpoints.up('md'), { noSsr: true });
    const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)', { noSsr: true });
    const saveData = Boolean(navigator.connection?.saveData);

    if (!video?.key || !isDesktop || reducedMotion || saveData) return null;

    // Keyed on the video so all state resets when the movie changes.
    return <TrailerPreview key={video.key} videoKey={video.key} title={title} paused={paused} />;
}
