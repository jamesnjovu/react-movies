import {
    AppBar, Badge, Box, Button, Container, Divider, Drawer, IconButton, List, ListItemButton,
    ListItemIcon, ListItemText, Menu, MenuItem, Toolbar, Tooltip, Typography, useScrollTrigger,
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import SearchIcon from "@mui/icons-material/Search";
import HomeIcon from "@mui/icons-material/HomeOutlined";
import MovieIcon from "@mui/icons-material/MovieOutlined";
import LiveTvIcon from "@mui/icons-material/LiveTvOutlined";
import AnimationIcon from "@mui/icons-material/AnimationOutlined";
import ExploreIcon from "@mui/icons-material/ExploreOutlined";
import LibraryIcon from "@mui/icons-material/VideoLibraryOutlined";
import MovieFilterIcon from "@mui/icons-material/MovieFilter";
import AutoModeIcon from "@mui/icons-material/AutoMode";
import BlurOffIcon from "@mui/icons-material/BlurOff";
import CheckIcon from "@mui/icons-material/Check";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { NavLink, Link as RouterLink, useLocation } from "react-router-dom";
import { useSeason, useStore } from "../../store/store";
import { SEASONS, SEASON_META } from "../../utils/season";
import { isHeroPage } from "../../utils/routes";
import { useReducedMotion } from "./SeasonalEffect";
import SearchDialog from "./SearchDialog";

export const APP_NAME = 'CineScope';

const NAV = [
    { to: '/', label: 'Home', icon: HomeIcon, end: true },
    { to: '/movies', label: 'Movies', icon: MovieIcon },
    { to: '/series', label: 'TV Series', icon: LiveTvIcon },
    { to: '/anime', label: 'Anime', icon: AnimationIcon },
    { to: '/discover', label: 'Discover', icon: ExploreIcon },
    { to: '/library', label: 'My Library', icon: LibraryIcon, badge: true },
];

const SHORTCUT_LABEL = typeof navigator !== 'undefined' && /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent || '')
    ? '⌘K'
    : 'Ctrl K';

function SearchTrigger({ onOpen }) {
    return (
        <Box
            component="button"
            type="button"
            onClick={onOpen}
            aria-label="Open search"
            sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                borderRadius: 999,
                bgcolor: 'rgba(12, 14, 22, 0.72)',
                backdropFilter: 'blur(14px)',
                border: '1px solid rgba(255,255,255,.16)',
                px: 1.75,
                py: 0.85,
                width: '100%',
                color: 'rgba(255,255,255,.68)',
                cursor: 'pointer',
                font: 'inherit',
                fontSize: '0.88rem',
                textAlign: 'left',
                boxShadow: '0 4px 16px rgba(0,0,0,.25)',
                transition: 'background-color .2s, border-color .2s, color .2s',
                '&:hover': {
                    bgcolor: 'rgba(18, 21, 32, 0.88)',
                    borderColor: 'rgba(255,255,255,.32)',
                    color: '#fff',
                },
            }}
        >
            <SearchIcon sx={{ fontSize: 20, flexShrink: 0 }} />
            <Box component="span" sx={{ flexGrow: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                Search movies, series, anime…
            </Box>
            <Box
                component="kbd"
                sx={{
                    fontFamily: 'inherit',
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    px: 0.8,
                    py: 0.2,
                    borderRadius: 1,
                    bgcolor: 'rgba(255,255,255,0.08)',
                    border: '1px solid rgba(255,255,255,0.14)',
                    color: 'rgba(255,255,255,0.7)',
                    flexShrink: 0,
                }}
            >
                {SHORTCUT_LABEL}
            </Box>
        </Box>
    );
}

function Logo() {
    return (
        <Box
            component={RouterLink}
            to="/"
            sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.1,
                flexShrink: 0,
                color: 'inherit',
                textDecoration: 'none',
                mr: { xs: 0, md: 2.5, lg: 3.5 },
            }}
        >
            <Box
                sx={{
                    width: 32,
                    height: 32,
                    borderRadius: 2,
                    display: 'grid',
                    placeItems: 'center',
                    background: 'linear-gradient(135deg, #ff2e4c 0%, #e50914 60%, #b20710 100%)',
                    boxShadow: '0 4px 14px rgba(229, 9, 20, 0.45)',
                }}
            >
                <MovieFilterIcon sx={{ fontSize: 19, color: '#fff' }} />
            </Box>
            <Typography variant="h6" sx={{ fontWeight: 800, letterSpacing: '-.03em', fontSize: '1.2rem' }}>
                Cine<Box component="span" sx={{ color: 'primary.main' }}>Scope</Box>
            </Typography>
        </Box>
    );
}

const SeasonPicker = observer(function SeasonPicker() {
    const season = useSeason();
    const reducedMotion = useReducedMotion();
    const [anchor, setAnchor] = useState(null);
    const { seasonPreference, activeSeason, detectedSeason } = season;
    const ActiveIcon = activeSeason ? SEASON_META[activeSeason].icon : BlurOffIcon;
    const status = activeSeason
        ? `${SEASON_META[activeSeason].label}${seasonPreference === 'auto' ? ' (auto)' : ''}`
        : 'Off';
    const label = `Seasonal effects: ${status}`;
    const options = [
        { value: 'auto', label: `Auto (${SEASON_META[detectedSeason].label})`, icon: AutoModeIcon },
        ...SEASONS.map(value => ({ value, label: SEASON_META[value].label, icon: SEASON_META[value].icon })),
        { value: 'off', label: 'Off', icon: BlurOffIcon, divider: true },
    ];

    const choose = (value) => {
        season.setSeasonPreference(value);
        setAnchor(null);
    };

    return (
        <>
            <Tooltip title={label}>
                <IconButton
                    aria-label={label}
                    aria-haspopup="true"
                    aria-controls={anchor ? 'season-menu' : undefined}
                    aria-expanded={anchor ? 'true' : undefined}
                    onClick={(e) => setAnchor(e.currentTarget)}
                >
                    <ActiveIcon />
                </IconButton>
            </Tooltip>
            <Menu
                id="season-menu"
                anchorEl={anchor}
                open={Boolean(anchor)}
                onClose={() => setAnchor(null)}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                MenuListProps={{ 'aria-label': 'Seasonal effects' }}
            >
                {options.flatMap(option => {
                    const selected = option.value === seasonPreference;
                    const item = (
                        <MenuItem
                            key={option.value}
                            role="menuitemradio"
                            aria-checked={selected}
                            selected={selected}
                            onClick={() => choose(option.value)}
                        >
                            <ListItemIcon><option.icon fontSize="small" /></ListItemIcon>
                            <ListItemText>{option.label}</ListItemText>
                            {selected && <CheckIcon fontSize="small" sx={{ ml: 2, color: 'primary.main' }} />}
                        </MenuItem>
                    );
                    return option.divider ? [<Divider key={`${option.value}-divider`} />, item] : [item];
                })}
                {reducedMotion && [
                    <Divider key="motion-divider" />,
                    <MenuItem key="motion-note" disabled sx={{ maxWidth: 260, whiteSpace: 'normal', '&.Mui-disabled': { opacity: 1 } }}>
                        <Typography variant="caption" color="text.secondary">
                            Animations are paused because your device prefers reduced motion.
                        </Typography>
                    </MenuItem>,
                ]}
            </Menu>
        </>
    );
});

function Header() {
    const store = useStore();
    const location = useLocation();
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const scrolled = useScrollTrigger({ disableHysteresis: true, threshold: 24 });
    const libraryCount = store.favorites.length + store.watchlist.length;
    const transparent = !scrolled && isHeroPage(location.pathname);

    // Cmd+K / Ctrl+K (or `/` outside inputs) opens the search modal.
    useEffect(() => {
        const onKeyDown = (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setSearchOpen(open => !open);
            } else if (
                e.key === '/'
                && !searchOpen
                && !e.metaKey && !e.ctrlKey && !e.altKey
                && !['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName)
                && !e.target?.isContentEditable
            ) {
                e.preventDefault();
                setSearchOpen(true);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [searchOpen]);

    return (
        <AppBar
            position="fixed"
            elevation={0}
            sx={{
                bgcolor: transparent ? 'transparent' : 'rgba(6,7,10,.88)',
                backgroundImage: transparent
                    ? 'linear-gradient(180deg, rgba(6,7,10,.92) 0%, rgba(6,7,10,.52) 60%, transparent 100%)'
                    : 'none',
                backdropFilter: transparent ? 'none' : 'saturate(180%) blur(20px)',
                borderBottom: '1px solid',
                borderColor: transparent ? 'transparent' : 'rgba(255,255,255,.07)',
                transition: 'background-color .3s ease, border-color .3s ease',
            }}
        >
            <Container maxWidth="xl">
                <Toolbar disableGutters sx={{ gap: 1 }}>
                    <IconButton
                        aria-label="Open menu"
                        onClick={() => setDrawerOpen(true)}
                        sx={{ display: { md: 'none' }, mr: 0.5 }}
                    >
                        <MenuIcon />
                    </IconButton>
                    <Logo />
                    {/* Six links fit inline from md up with tighter padding below lg; the
                        search trigger pill joins them from lg up (see below). */}
                    <Box component="nav" sx={{ display: { xs: 'none', md: 'flex' }, gap: { md: 0.25, lg: 0.5 }, flexGrow: 1, flexShrink: 0 }}>
                        {NAV.map(item => (
                            <Button
                                key={item.to}
                                component={NavLink}
                                to={item.to}
                                end={item.end}
                                color="inherit"
                                sx={{
                                    position: 'relative',
                                    minWidth: 0,
                                    px: { md: 1.25, lg: 1.75 },
                                    py: 1,
                                    whiteSpace: 'nowrap',
                                    fontSize: '0.92rem',
                                    fontWeight: 500,
                                    color: 'rgba(255,255,255,.72)',
                                    '&:hover': {
                                        color: '#ffffff',
                                        bgcolor: 'rgba(255,255,255,.06)',
                                    },
                                    '&.active': {
                                        color: '#ffffff',
                                        fontWeight: 700,
                                        bgcolor: 'transparent',
                                        '&::after': {
                                            content: '""',
                                            position: 'absolute',
                                            left: 14,
                                            right: 14,
                                            bottom: 4,
                                            height: 2.5,
                                            borderRadius: 2,
                                            bgcolor: 'primary.main',
                                            boxShadow: '0 0 10px rgba(229, 9, 20, 0.8)',
                                        },
                                    },
                                }}
                            >
                                {item.badge ? (
                                    <Badge badgeContent={libraryCount} color="primary" max={99} sx={{ '& .MuiBadge-badge': { right: -10 } }}>
                                        {item.label}
                                    </Badge>
                                ) : item.label}
                            </Button>
                        ))}
                    </Box>
                    <Box sx={{ flexGrow: 1, display: { md: 'none' } }} />
                    <SeasonPicker />
                    <Box sx={{ display: { xs: 'none', lg: 'block' }, flex: '0 1 320px', minWidth: 180 }}>
                        <SearchTrigger onOpen={() => setSearchOpen(true)} />
                    </Box>
                    <Tooltip title="Search (⌘K)">
                        <IconButton aria-label="Search" onClick={() => setSearchOpen(true)} sx={{ display: { lg: 'none' } }}>
                            <SearchIcon />
                        </IconButton>
                    </Tooltip>
                </Toolbar>
            </Container>
            <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
            <Drawer
                open={drawerOpen}
                onClose={() => setDrawerOpen(false)}
                PaperProps={{ sx: { width: 280, bgcolor: 'background.default' } }}
            >
                <Box sx={{ p: 2 }}><Logo /></Box>
                <Divider />
                <List onClick={() => setDrawerOpen(false)}>
                    {NAV.map(item => (
                        <ListItemButton
                            key={item.to}
                            component={NavLink}
                            to={item.to}
                            end={item.end}
                            sx={{ '&.active': { bgcolor: 'rgba(229,9,20,.14)', color: 'primary.light' } }}
                        >
                            <ListItemIcon sx={{ color: 'inherit' }}>
                                <Badge badgeContent={item.badge ? libraryCount : 0} color="primary">
                                    <item.icon />
                                </Badge>
                            </ListItemIcon>
                            <ListItemText primary={item.label} />
                        </ListItemButton>
                    ))}
                </List>
            </Drawer>
        </AppBar>
    );
}

export default observer(Header);
