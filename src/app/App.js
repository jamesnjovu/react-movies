import { Box, CircularProgress, Container, Toolbar } from '@mui/material';
import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import Header from './layout/components/Header';
import Footer from './layout/components/Footer';
import ScrollToTop from './layout/components/ScrollToTop';
import SeasonalEffect from './layout/components/SeasonalEffect';
import Toaster from './layout/components/Toaster';
import PwaInstallPrompt from './layout/components/PwaInstallPrompt';
import Home from './layout/main/Home';
import { isHeroPage } from './utils/routes';

const Discover = lazy(() => import('./layout/main/Discover'));
const Search = lazy(() => import('./layout/main/Search'));
const SectionPage = lazy(() => import('./layout/main/SectionPage'));
const CategoryPage = lazy(() => import('./layout/main/CategoryPage'));
const MovieDetails = lazy(() => import('./layout/main/MovieDetails'));
const TvDetails = lazy(() => import('./layout/main/TvDetails'));
const PersonDetails = lazy(() => import('./layout/main/PersonDetails'));
const Library = lazy(() => import('./layout/main/Library'));
const NotFound = lazy(() => import('./layout/main/NotFound'));

function App() {
  const { pathname } = useLocation();

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <ScrollToTop />
      <Header />
      {!isHeroPage(pathname) && <Toolbar />}
      <Container maxWidth="xl" component="main" sx={{ flexGrow: 1, overflowX: 'clip' }}>
        <Suspense fallback={<Box sx={{ display: 'grid', placeItems: 'center', py: 20 }}><CircularProgress /></Box>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="discover" element={<Discover />} />
            <Route path="search" element={<Search />} />
            {/* Keyed so switching between sections starts each page fresh. */}
            <Route path="movies" element={<SectionPage key="movies" section="movies" />} />
            <Route path="series" element={<SectionPage key="series" section="series" />} />
            <Route path="anime" element={<SectionPage key="anime" section="anime" />} />
            <Route path="movies/:category" element={<CategoryPage key="movies" section="movies" />} />
            <Route path="series/:category" element={<CategoryPage key="series" section="series" />} />
            <Route path="anime/:category" element={<CategoryPage key="anime" section="anime" />} />
            <Route path="movie/:id" element={<MovieDetails />} />
            <Route path="tv/:id" element={<TvDetails />} />
            <Route path="person/:id" element={<PersonDetails />} />
            <Route path="library" element={<Library />} />
            <Route path="liked" element={<Navigate to="/library" replace />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </Container>
      <Footer />
      <Toaster />
      <PwaInstallPrompt />
      <SeasonalEffect />
    </Box>
  );
}

export default App;
