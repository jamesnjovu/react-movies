import { Box, Container, Divider, Link, Stack, Typography } from "@mui/material";
import MovieFilterIcon from "@mui/icons-material/MovieFilter";
import { Link as RouterLink } from "react-router-dom";

const FOOTER_LINKS = [
    { to: '/', label: 'Home' },
    { to: '/movies', label: 'Movies' },
    { to: '/series', label: 'TV Series' },
    { to: '/anime', label: 'Anime' },
    { to: '/discover', label: 'Discover' },
    { to: '/library', label: 'My Library' },
];

export default function Footer() {
    return (
        <Box
            component="footer"
            sx={{
                borderTop: '1px solid',
                borderColor: 'divider',
                mt: 10,
                py: { xs: 5, md: 6 },
                bgcolor: 'rgba(11, 13, 19, 0.6)',
            }}
        >
            <Container maxWidth="xl">
                <Stack
                    direction={{ xs: 'column', md: 'row' }}
                    justifyContent="space-between"
                    alignItems={{ xs: 'flex-start', md: 'center' }}
                    spacing={3}
                >
                    <Box>
                        <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
                            <Box
                                sx={{
                                    width: 26,
                                    height: 26,
                                    borderRadius: 1.5,
                                    display: 'grid',
                                    placeItems: 'center',
                                    background: 'linear-gradient(135deg, #ff2e4c 0%, #e50914 100%)',
                                }}
                            >
                                <MovieFilterIcon sx={{ fontSize: 16, color: '#fff' }} />
                            </Box>
                            <Typography variant="subtitle1" sx={{ fontWeight: 800, letterSpacing: '-.02em' }}>
                                Cine<Box component="span" sx={{ color: 'primary.main' }}>Scope</Box>
                            </Typography>
                        </Stack>
                        <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 420 }}>
                            Discover trending films, binge-worthy series, anime, and public-domain classics in one cinematic space.
                        </Typography>
                    </Box>

                    <Stack direction="row" spacing={{ xs: 2, sm: 3 }} flexWrap="wrap" useFlexGap>
                        {FOOTER_LINKS.map(item => (
                            <Link
                                key={item.to}
                                component={RouterLink}
                                to={item.to}
                                underline="hover"
                                color="text.secondary"
                                variant="body2"
                                sx={{ fontWeight: 500, '&:hover': { color: 'text.primary' } }}
                            >
                                {item.label}
                            </Link>
                        ))}
                    </Stack>
                </Stack>

                <Divider sx={{ my: 3 }} />

                <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    justifyContent="space-between"
                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                    spacing={1}
                >
                    <Typography variant="caption" color="text.secondary">
                        Movie data and images provided by{' '}
                        <Link href="https://www.themoviedb.org" target="_blank" rel="noopener noreferrer" color="inherit" underline="always">
                            TMDB
                        </Link>
                        . This product uses the TMDB API but is not endorsed or certified by TMDB.
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                        © {new Date().getFullYear()} CineScope
                    </Typography>
                </Stack>
            </Container>
        </Box>
    );
}
