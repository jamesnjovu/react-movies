import { Link, Typography } from "@mui/material";
import { Navigate, Link as RouterLink, useParams } from "react-router-dom";
import { SECTIONS } from "../../api/movie_agent";
import { useDocumentTitle, usePaginated } from "../../hooks/useAsync";
import MovieGrid from "../components/MovieGrid";
import { ErrorState } from "../components/StateViews";

function CategoryList({ sectionKey, category }) {
    const section = SECTIONS[sectionKey];
    const { title, fetch: fetchPage } = section.categories[category];
    const { items, loading, error, loadMore, retry, hasMore } = usePaginated(
        (page) => fetchPage(page),
        [sectionKey, category],
    );
    // "Popular" alone is ambiguous in the tab title, "Trending Movies" is not.
    useDocumentTitle(title.includes(section.label) ? title : `${section.label}: ${title}`);

    return (
        <>
            <Link
                component={RouterLink}
                to={section.path}
                variant="overline"
                color="primary"
                underline="hover"
                sx={{ display: 'inline-block', mt: 3, fontWeight: 700, letterSpacing: 2 }}
            >
                {section.label}
            </Link>
            <Typography variant="h4" component="h1" sx={{ mb: 3 }}>{title}</Typography>
            {error && items.length === 0
                ? <ErrorState error={error} onRetry={retry} />
                : <MovieGrid items={items} loading={loading} hasMore={hasMore && !error} onLoadMore={loadMore} />}
        </>
    );
}

// A full, infinitely scrolling list for one category of a section, e.g. /series/top_rated.
export default function CategoryPage({ section = 'movies' }) {
    const { category } = useParams();
    const { path, categories } = SECTIONS[section];
    if (!Object.prototype.hasOwnProperty.call(categories, category)) return <Navigate to={path} replace />;
    return <CategoryList sectionKey={section} category={category} />;
}
