import { Avatar, Box, Grid, Link, Skeleton, Stack, Tooltip, Typography } from "@mui/material";
import PersonIcon from "@mui/icons-material/Person";
import { Link as RouterLink } from "react-router-dom";
import { imageUrl } from "../../api/movie_agent";
import { region } from "../../utils/format";
import BackButton from "./BackButton";
import BackdropTrailer from "./BackdropTrailer";
import { PosterPlaceholder } from "./MovieCard";
import { ErrorState } from "./StateViews";

// Building blocks shared by the movie and TV details pages.

export const roundButton = {
    width: 44,
    height: 44,
    border: '1px solid rgba(255,255,255,.22)',
    bgcolor: 'rgba(255,255,255,.1)',
    backdropFilter: 'blur(12px)',
    color: '#fff',
    '&:hover': { bgcolor: 'rgba(255,255,255,.2)', borderColor: 'rgba(255,255,255,.38)' },
};

export const primaryCtaSx = {
    bgcolor: '#ffffff',
    color: '#06070a',
    fontWeight: 700,
    px: 3.25,
    boxShadow: '0 8px 24px rgba(0,0,0,.4)',
    '&:hover': { bgcolor: 'rgba(255,255,255,.88)', transform: 'translateY(-1px)' },
    '&.Mui-disabled': { bgcolor: 'rgba(255,255,255,.16)', color: 'rgba(255,255,255,.45)' },
};

export const secondaryCtaSx = {
    bgcolor: 'rgba(255,255,255,.12)',
    color: '#ffffff',
    backdropFilter: 'blur(12px)',
    border: '1px solid rgba(255,255,255,.22)',
    '&:hover': { bgcolor: 'rgba(255,255,255,.22)', borderColor: 'rgba(255,255,255,.38)' },
    '&.Mui-disabled': { bgcolor: 'rgba(255,255,255,.06)', color: 'rgba(255,255,255,.35)', borderColor: 'rgba(255,255,255,.1)' },
};

// Opens the share sheet, or copies the page link where sharing isn't supported.
export async function sharePage(title, notify) {
    const url = window.location.href;
    try {
        if (navigator.share) {
            await navigator.share({ title, url });
        } else {
            await navigator.clipboard.writeText(url);
            notify('Link copied to clipboard');
        }
    } catch (_e) {
        // The user cancelled the share sheet.
    }
}

export function CastCard({ person, subtitle }) {
    return (
        <Box
            component={RouterLink}
            to={`/person/${person.id}`}
            sx={{
                textDecoration: 'none',
                color: 'inherit',
                textAlign: 'center',
                '&:hover .cast-name': { color: '#ffffff' },
                '&:hover .cast-avatar': { transform: 'scale(1.04)', borderColor: 'rgba(255,255,255,0.35)' },
            }}
        >
            <Avatar
                className="cast-avatar"
                src={imageUrl(person.profile_path, 'w185') || undefined}
                alt={person.name}
                sx={{
                    width: '100%',
                    height: 'auto',
                    aspectRatio: '1',
                    mb: 1.25,
                    bgcolor: 'background.paper',
                    border: '2px solid rgba(255,255,255,0.1)',
                    transition: 'transform .25s ease, border-color .25s ease',
                }}
            >
                <PersonIcon sx={{ fontSize: 48 }} />
            </Avatar>
            <Typography className="cast-name" variant="subtitle2" noWrap sx={{ fontWeight: 600 }}>{person.name}</Typography>
            <Typography variant="caption" color="text.secondary" noWrap component="div">{person.character}</Typography>
            {subtitle && (
                <Typography variant="caption" color="text.secondary" noWrap component="div">{subtitle}</Typography>
            )}
        </Box>
    );
}

// Where-to-watch categories in order of preference (cheapest first).
export const OFFERS = [
    { key: 'free', label: 'Free', action: 'Watch free on' },
    { key: 'ads', label: 'With ads', action: 'Watch free on' },
    { key: 'flatrate', label: 'Stream', action: 'Stream on' },
    { key: 'rent', label: 'Rent', action: 'Rent on' },
    { key: 'buy', label: 'Buy', action: 'Buy on' },
];

export const localProviders = (providers) => providers?.results?.[region()] || providers?.results?.US || null;

// The best way to watch legally, e.g. { label: 'Watch free on Tubi', link }.
export const bestOffer = (local) => {
    if (!local) return null;
    const offer = OFFERS.find(o => local[o.key]?.length);
    if (!offer) return null;
    const provider = [...local[offer.key]].sort((a, b) => a.display_priority - b.display_priority)[0];
    return { label: `${offer.action} ${provider.provider_name}`, link: local.link, free: offer.key === 'free' || offer.key === 'ads' };
};

export function Providers({ providers }) {
    const local = localProviders(providers);
    if (!local) return null;
    const groups = OFFERS
        .map(o => [o.label, local[o.key]])
        .filter(([, list]) => list && list.length);
    if (!groups.length) return null;

    return (
        <Box>
            <Typography variant="h6" sx={{ mb: 1 }}>Where to watch</Typography>
            <Stack spacing={1.5}>
                {groups.map(([label, list]) => (
                    <Stack key={label} direction="row" alignItems="center" spacing={1.5}>
                        <Typography variant="body2" color="text.secondary" sx={{ width: 64, flexShrink: 0 }}>{label}</Typography>
                        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                            {list.slice(0, 8).map(p => (
                                <Tooltip key={p.provider_id} title={p.provider_name}>
                                    <Link href={local.link} target="_blank" rel="noopener noreferrer">
                                        <Avatar variant="rounded" src={imageUrl(p.logo_path, 'w92')} alt={p.provider_name} sx={{ width: 40, height: 40 }} />
                                    </Link>
                                </Tooltip>
                            ))}
                        </Stack>
                    </Stack>
                ))}
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                Availability data by JustWatch.
            </Typography>
        </Box>
    );
}

export function Fact({ label, children }) {
    return (
        <Box>
            <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 1 }}>{label}</Typography>
            <Typography>{children || '-'}</Typography>
        </Box>
    );
}

// The side card holding providers and facts.
export function FactsCard({ children }) {
    return (
        <Stack
            spacing={2.5}
            sx={{
                my: { md: 5 },
                p: 3,
                borderRadius: 3,
                bgcolor: 'rgba(17, 19, 27, 0.72)',
                backdropFilter: 'blur(12px)',
                border: '1px solid rgba(255,255,255,0.08)',
            }}
        >
            {children}
        </Stack>
    );
}

// The hero bleeds out to the page edges (`HERO_MX` undoes the container's gutters) and insets
// its content again by `HERO_PX`. Its top padding clears the fixed header (56px on phones,
// 64px from sm up) and leaves the back button just above the poster and title.
const HERO_MX = { xs: -2, sm: -3 };
const HERO_PX = { xs: 2, sm: 3, md: 6 };
const HERO_PT = { xs: 9, sm: 10 };
const HERO_SPACING = { xs: 3, md: 5 };

// The back button, left-aligned with the poster (positioned to sit above the backdrop).
function HeroBack({ fallback }) {
    return (
        <Box sx={{ position: 'relative', zIndex: 2, px: HERO_PX, mb: 2.5 }}>
            <BackButton fallback={fallback} />
        </Box>
    );
}

// Same layout as DetailHero, so nothing jumps when the page loads.
export function DetailsSkeleton({ backTo }) {
    return (
        <Box sx={{ mx: HERO_MX, pt: HERO_PT }}>
            <HeroBack fallback={backTo} />
            <Grid container spacing={HERO_SPACING} sx={{ px: HERO_PX }}>
                <Grid item xs={7} sm={4} md={3} sx={{ mx: { xs: 'auto', sm: 0 } }}>
                    <Skeleton variant="rounded" sx={{ aspectRatio: '2 / 3', height: 'auto', borderRadius: 3 }} />
                </Grid>
                <Grid item xs={12} sm={8} md={9}>
                    <Skeleton variant="text" sx={{ fontSize: '3rem', width: '60%' }} />
                    <Skeleton width="40%" />
                    <Skeleton variant="rounded" height={120} sx={{ mt: 3 }} />
                </Grid>
            </Grid>
        </Box>
    );
}

// A failed details page keeps the back button where the hero puts it, so there is a way out.
export function DetailsError({ error, onRetry, backTo }) {
    return (
        <Box sx={{ mx: HERO_MX, pt: HERO_PT }}>
            <HeroBack fallback={backTo} />
            <ErrorState error={error} onRetry={onRetry} />
        </Box>
    );
}

// Full-bleed backdrop (with the muted trailer preview), a back button, then the poster on the
// left and `children` on the right. `item` is a normalized movie or show; `backTo` is where the
// back button goes when there is no earlier page in the app.
export function DetailHero({ item, trailer, paused, posterIcon, backTo, children }) {
    return (
        <Box
            sx={{
                position: 'relative',
                isolation: 'isolate',
                mx: HERO_MX,
                pt: HERO_PT,
                pb: { xs: 5, md: 9 },
                overflow: 'hidden',
                bgcolor: '#06070a',
            }}
        >
            {item.backdrop_path && (
                <Box
                    component="img"
                    src={imageUrl(item.backdrop_path, 'w1280')}
                    alt=""
                    sx={{
                        position: 'absolute',
                        inset: 0,
                        zIndex: 0,
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        objectPosition: 'center 20%',
                    }}
                />
            )}
            <BackdropTrailer video={trailer} title={item.title} paused={paused} />
            <Box
                sx={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: 1,
                    background: [
                        'linear-gradient(90deg, rgba(6,7,10,0.96) 0%, rgba(6,7,10,0.82) 48%, rgba(6,7,10,0.45) 100%)',
                        'linear-gradient(0deg, #06070a 0%, rgba(6,7,10,0.7) 18%, transparent 45%)',
                        'linear-gradient(180deg, rgba(6,7,10,0.72) 0%, transparent 22%)',
                    ].join(', '),
                }}
            />
            <HeroBack fallback={backTo} />
            <Grid container spacing={HERO_SPACING} sx={{ position: 'relative', zIndex: 2, px: HERO_PX }}>
                <Grid item xs={7} sm={4} md={3} sx={{ mx: { xs: 'auto', sm: 0 } }}>
                    <Box
                        sx={{
                            position: 'relative',
                            aspectRatio: '2 / 3',
                            borderRadius: 3,
                            overflow: 'hidden',
                            border: '1px solid rgba(255,255,255,0.14)',
                            boxShadow: '0 24px 60px rgba(0,0,0,0.75)',
                        }}
                    >
                        {item.poster_path ? (
                            <Box component="img" src={imageUrl(item.poster_path, 'w500')} alt={`${item.title} poster`} sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : <PosterPlaceholder icon={posterIcon} />}
                    </Box>
                </Grid>
                <Grid item xs={12} sm={8} md={9}>
                    {children}
                </Grid>
            </Grid>
        </Box>
    );
}
