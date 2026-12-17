import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import { HashRouter, Link, MemoryRouter, Route, Routes } from "react-router-dom";
import BackButton from "./BackButton";

const routes = (
    <Routes>
        <Route path="/" element={<h1>Home page</h1>} />
        <Route path="/movies" element={<h1>Movies hub</h1>} />
        <Route path="/movie/:id" element={<BackButton fallback="/movies" />} />
    </Routes>
);

const clickBack = () => fireEvent.click(screen.getByRole('button', { name: 'Back' }));

describe('BackButton', () => {
    it('goes back to the previous page in the app', () => {
        render(<MemoryRouter initialEntries={['/', '/movie/1']} initialIndex={1}>{routes}</MemoryRouter>);
        clickBack();
        expect(screen.getByRole('heading', { name: 'Home page' })).toBeInTheDocument();
    });

    it('opens the fallback when the page was opened directly', () => {
        // MemoryRouter gives each initial entry a random key, while the hash and browser routers
        // give the first page of a visit the key 'default'. This entry stands in for that page.
        render(<MemoryRouter initialEntries={[{ pathname: '/movie/1', key: 'default' }]}>{routes}</MemoryRouter>);
        clickBack();
        expect(screen.getByRole('heading', { name: 'Movies hub' })).toBeInTheDocument();
    });

    describe('with the HashRouter the app uses', () => {
        it('replaces a directly opened page with the fallback', () => {
            window.history.replaceState(null, '', '/#/movie/1');
            const before = window.history.length;
            render(<HashRouter>{routes}</HashRouter>);
            clickBack();
            expect(screen.getByRole('heading', { name: 'Movies hub' })).toBeInTheDocument();
            expect(window.location.hash).toBe('#/movies');
            expect(window.history.length).toBe(before);
        });

        it('goes back after navigating within the app', async () => {
            window.history.replaceState(null, '', '/#/');
            render(<HashRouter><Link to="/movie/1">Open movie</Link>{routes}</HashRouter>);
            fireEvent.click(screen.getByRole('link', { name: 'Open movie' }));
            clickBack();
            expect(await screen.findByRole('heading', { name: 'Home page' })).toBeInTheDocument();
            expect(window.location.hash).toBe('#/');
        });
    });
});
