import { Box, Button } from "@mui/material";
import { observer } from "mobx-react-lite";
import agents from "../../api/movie_agent";
import { useAsync, useDocumentTitle } from "../../hooks/useAsync";
import { useStore } from "../../store/store";
import HeroBanner from "../components/HeroBanner";
import MovieRow from "../components/MovieRow";
import { CategoryRow, FreeClassicsRow, FreeToStreamRow, GenreChips } from "../components/SectionRows";
import { ErrorState } from "../components/StateViews";

function Home() {
    const store = useStore();
    const trending = useAsync(() => agents.trendingAll(), []);
    useDocumentTitle();

    if (trending.error) {
        return <Box sx={{ pt: 10 }}><ErrorState error={trending.error} onRetry={trending.retry} /></Box>;
    }

    return (
        <>
            <HeroBanner items={trending.data?.results} loading={trending.loading} />
            <Box sx={{ position: 'relative', mt: { xs: -2, md: -4 } }}>
                <GenreChips />
                {store.recent.length > 0 && (
                    <MovieRow
                        title="Continue exploring"
                        items={store.recent}
                        action={<Button size="small" color="inherit" onClick={() => store.clearList('recent')}>Clear</Button>}
                    />
                )}
                <CategoryRow section="movies" category="trending" />
                <CategoryRow section="series" category="trending" />
                <CategoryRow section="anime" category="series" />
                {store.watchlist.length > 0 && (
                    <MovieRow title="Your Watchlist" items={store.watchlist} seeAllTo="/library?tab=watchlist" />
                )}
                <FreeToStreamRow />
                <CategoryRow section="movies" category="popular" />
                <CategoryRow section="movies" category="now_playing" />
                <CategoryRow section="movies" category="top_rated" />
                <CategoryRow section="movies" category="upcoming" />
                <FreeClassicsRow />
            </Box>
        </>
    );
}

export default observer(Home);
