import { Button } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useLocation, useNavigate } from "react-router-dom";

// Goes back to the previous page in the app. A page opened directly (a fresh tab, a shared
// link or a refresh on the first page) has no earlier entry of ours to return to, so it opens
// `fallback` instead and never leaves the site. The hash and browser routers give that first
// entry the key 'default'; every page navigated to after it gets a generated key.
export default function BackButton({ fallback = '/', sx }) {
    const navigate = useNavigate();
    const location = useLocation();

    const goBack = () => {
        if (location.key === 'default') navigate(fallback, { replace: true });
        else navigate(-1);
    };

    return (
        <Button
            size="small"
            color="inherit"
            startIcon={<ArrowBackIcon />}
            onClick={goBack}
            sx={[
                {
                    // Sits above the spaced Grid that follows it, whose negative top margin would
                    // otherwise cover the bottom of the button and take its clicks.
                    zIndex: 1,
                    paddingInline: 1.5,
                    border: '1px solid rgba(255,255,255,.25)',
                    bgcolor: 'rgba(0,0,0,.35)',
                    backdropFilter: 'blur(8px)',
                    '&:hover': { bgcolor: 'rgba(0,0,0,.55)', borderColor: 'rgba(255,255,255,.4)' },
                },
                ...(Array.isArray(sx) ? sx : [sx]),
            ]}
        >
            Back
        </Button>
    );
}
