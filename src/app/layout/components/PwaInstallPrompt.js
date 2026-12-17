import { Box, Button, Fade, IconButton, Stack, Typography } from "@mui/material";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import CloseIcon from "@mui/icons-material/Close";
import { useEffect, useState } from "react";

const DISMISS_KEY = 'cinescope:pwaPromptDismissed';

const isStandalone = () => Boolean(
    window.matchMedia?.('(display-mode: standalone)')?.matches
    || window.navigator.standalone === true,
);

const wasDismissed = () => {
    try {
        return sessionStorage.getItem(DISMISS_KEY) === '1';
    } catch (_e) {
        return false;
    }
};

// Bottom-left floating PWA install prompt. Only shown in browsers that support
// the native `beforeinstallprompt` install flow and haven't installed the app yet.
export default function PwaInstallPrompt() {
    const [deferredPrompt, setDeferredPrompt] = useState(null);
    const [dismissed, setDismissed] = useState(() => wasDismissed());
    const [installed, setInstalled] = useState(() => isStandalone());

    useEffect(() => {
        if (installed) return undefined;

        const onBeforeInstall = (e) => {
            e.preventDefault();
            setDeferredPrompt(e);
        };
        const onInstalled = () => {
            setInstalled(true);
            setDeferredPrompt(null);
        };

        window.addEventListener('beforeinstallprompt', onBeforeInstall);
        window.addEventListener('appinstalled', onInstalled);
        return () => {
            window.removeEventListener('beforeinstallprompt', onBeforeInstall);
            window.removeEventListener('appinstalled', onInstalled);
        };
    }, [installed]);

    const visible = !installed && !dismissed && Boolean(deferredPrompt);

    const handleDismiss = () => {
        setDismissed(true);
        try {
            sessionStorage.setItem(DISMISS_KEY, '1');
        } catch (_e) {
            // Ignore storage errors in private mode.
        }
    };

    const handleInstall = async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        try {
            const { outcome } = await deferredPrompt.userChoice;
            if (outcome === 'accepted') setInstalled(true);
        } catch (_e) {
            // Ignore prompt cancellation errors.
        }
        setDeferredPrompt(null);
    };

    if (!visible) return null;

    return (
        <Fade in={visible}>
            <Box
                role="region"
                aria-label="Install CineScope app"
                sx={{
                    position: 'fixed',
                    left: { xs: 14, sm: 24 },
                    bottom: { xs: 14, sm: 24 },
                    zIndex: 1200,
                    maxWidth: 'calc(100vw - 28px)',
                    p: 1.25,
                    pl: 1.5,
                    borderRadius: 3.5,
                    bgcolor: 'rgba(14, 16, 24, 0.92)',
                    backdropFilter: 'blur(18px)',
                    border: '1px solid rgba(255,255,255,0.14)',
                    boxShadow: '0 16px 44px rgba(0,0,0,0.65)',
                }}
            >
                <Stack direction="row" spacing={1.5} alignItems="center">
                    <Box
                        component="img"
                        src={`${process.env.PUBLIC_URL || ''}/icon.svg`}
                        alt=""
                        sx={{ width: 38, height: 38, borderRadius: 2, flexShrink: 0 }}
                    />
                    <Box sx={{ minWidth: 0 }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#fff', lineHeight: 1.2 }}>
                            Install CineScope
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', lineHeight: 1.25 }}>
                            Get the full-screen streaming app
                        </Typography>
                    </Box>
                    <Button
                        size="small"
                        variant="contained"
                        startIcon={<DownloadRoundedIcon sx={{ fontSize: '1rem !important' }} />}
                        onClick={handleInstall}
                        sx={{
                            ml: 0.5,
                            px: 2,
                            py: 0.7,
                            bgcolor: '#ffffff',
                            color: '#06070a',
                            fontWeight: 700,
                            flexShrink: 0,
                            '&:hover': { bgcolor: 'rgba(255,255,255,0.88)' },
                        }}
                    >
                        Install
                    </Button>
                    <IconButton
                        size="small"
                        aria-label="Dismiss install prompt"
                        onClick={handleDismiss}
                        sx={{ color: 'text.secondary', '&:hover': { color: '#fff', bgcolor: 'rgba(255,255,255,0.08)' } }}
                    >
                        <CloseIcon fontSize="small" />
                    </IconButton>
                </Stack>
            </Box>
        </Fade>
    );
}
