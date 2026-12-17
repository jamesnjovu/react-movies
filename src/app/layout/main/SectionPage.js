import { Box } from "@mui/material";
import { SECTIONS } from "../../api/movie_agent";
import { useAsync, useDocumentTitle } from "../../hooks/useAsync";
import HeroBanner from "../components/HeroBanner";
import MovieRow from "../components/MovieRow";
import { CategoryRow, FreeClassicsRow, FreeToStreamRow, GenreChips } from "../components/SectionRows";
import { ErrorState } from "../components/StateViews";

// The Movies, TV Series and Anime hubs: a hero from the section's first category, then a
// row for every category.
export default function SectionPage({ section: key }) {
    const section = SECTIONS[key];
    const [heroKey, ...rowKeys] = Object.keys(section.categories);
    const hero = useAsync(() => section.categories[heroKey].fetch(), [key]);
    useDocumentTitle(section.label);

    if (hero.error) {
        return <Box sx={{ pt: 10 }}><ErrorState error={hero.error} onRetry={hero.retry} /></Box>;
    }

    return (
        <>
            <HeroBanner items={hero.data?.results} loading={hero.loading} eyebrow={section.eyebrow} />
            <Box sx={{ position: 'relative', mt: { xs: -2, md: -3 }, zIndex: 2 }}>
                {section.type && <GenreChips type={section.type} />}
                <MovieRow
                    title={section.categories[heroKey].title}
                    items={hero.data?.results}
                    loading={hero.loading}
                    seeAllTo={`${section.path}/${heroKey}`}
                    variant="backdrop"
                />
                {key === 'movies' && <FreeToStreamRow variant="backdrop" />}
                {rowKeys.map(category => (
                    <CategoryRow
                        key={category}
                        section={key}
                        category={category}
                        variant={category === 'top_rated' ? 'ranked' : 'poster'}
                    />
                ))}
                {key === 'movies' && <FreeClassicsRow />}
            </Box>
        </>
    );
}
