import { createTheme, responsiveFontSizes } from "@mui/material/styles";

const DISPLAY_FONT = '"Plus Jakarta Sans", "Inter", "Helvetica", "Arial", sans-serif';
const BODY_FONT = '"Inter", "Roboto", "Helvetica", "Arial", sans-serif';

const theme = responsiveFontSizes(createTheme({
    palette: {
        mode: 'dark',
        primary: { main: '#e50914', light: '#ff3b47', dark: '#b20710', contrastText: '#ffffff' },
        secondary: { main: '#f5c518', contrastText: '#111111' },
        background: { default: '#06070a', paper: '#11131b' },
        text: { primary: '#f5f6f8', secondary: '#9ea5b8' },
        divider: 'rgba(255,255,255,0.08)',
    },
    shape: { borderRadius: 12 },
    typography: {
        fontFamily: BODY_FONT,
        h1: { fontFamily: DISPLAY_FONT, fontWeight: 800, letterSpacing: '-0.03em' },
        h2: { fontFamily: DISPLAY_FONT, fontWeight: 800, letterSpacing: '-0.025em' },
        h3: { fontFamily: DISPLAY_FONT, fontWeight: 800, letterSpacing: '-0.02em' },
        h4: { fontFamily: DISPLAY_FONT, fontWeight: 800, letterSpacing: '-0.02em' },
        h5: { fontFamily: DISPLAY_FONT, fontWeight: 700, letterSpacing: '-0.015em' },
        h6: { fontFamily: DISPLAY_FONT, fontWeight: 700, letterSpacing: '-0.01em' },
        button: { textTransform: 'none', fontWeight: 600, letterSpacing: '0.01em' },
    },
    components: {
        MuiCssBaseline: {
            styleOverrides: {
                body: {
                    backgroundColor: '#06070a',
                    backgroundImage: 'radial-gradient(ellipse 80% 50% at 50% -10%, rgba(229, 9, 20, 0.08), transparent 60%)',
                    backgroundAttachment: 'fixed',
                    scrollbarColor: '#2a2f3d #06070a',
                },
                '*::-webkit-scrollbar': { width: 9, height: 9 },
                '*::-webkit-scrollbar-thumb': { background: '#262b38', borderRadius: 8 },
                '*::-webkit-scrollbar-thumb:hover': { background: '#3a4154' },
                '*::-webkit-scrollbar-track': { background: 'transparent' },
            },
        },
        MuiPaper: {
            styleOverrides: {
                root: {
                    backgroundImage: 'none',
                },
            },
        },
        MuiButton: {
            defaultProps: { disableElevation: true },
            styleOverrides: {
                root: {
                    borderRadius: 999,
                    paddingInline: 22,
                    transition: 'transform 0.18s ease, background-color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease',
                    '&:active': { transform: 'scale(0.97)' },
                },
                sizeLarge: {
                    paddingBlock: 11,
                    paddingInline: 26,
                    fontSize: '0.95rem',
                },
            },
        },
        MuiChip: {
            styleOverrides: {
                root: {
                    fontWeight: 500,
                    backdropFilter: 'blur(8px)',
                },
            },
        },
        MuiDialog: {
            styleOverrides: {
                paper: {
                    backgroundColor: '#0e1017',
                    border: '1px solid rgba(255,255,255,0.08)',
                },
            },
        },
        MuiMenu: {
            styleOverrides: {
                paper: {
                    backgroundColor: 'rgba(17, 19, 27, 0.94)',
                    backdropFilter: 'blur(18px)',
                    border: '1px solid rgba(255,255,255,0.1)',
                },
            },
        },
    },
}));

export default theme;
