// Registers the CineScope PWA service worker (works on GitHub Pages subpath /react-movies/ and localhost).
export function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;

    const isLocalhost = Boolean(
        window.location.hostname === 'localhost'
        || window.location.hostname === '[::1]'
        || /^127(?:\.(?:25[0-5]|2[0-4]\d|[01]?\d\d?)){3}$/.test(window.location.hostname),
    );

    if (process.env.NODE_ENV !== 'production' && !isLocalhost) return;

    window.addEventListener('load', () => {
        const base = (process.env.PUBLIC_URL || '').replace(/\/+$/, '');
        const swUrl = `${base}/sw.js`;
        const scope = `${base}/`;

        navigator.serviceWorker.register(swUrl, { scope }).catch(() => {
            // Registration can fail in private browsing or when served over plain HTTP remotely.
        });
    });
}
