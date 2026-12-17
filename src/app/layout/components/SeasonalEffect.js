import { Box, useMediaQuery } from "@mui/material";
import { observer } from "mobx-react-lite";
import { useEffect, useRef, useState } from "react";
import { useSeason } from "../../store/store";

const TAU = Math.PI * 2;
// Longest step in seconds, so a dropped frame or a tab switch never makes particles jump.
const MAX_STEP = 0.05;

const PETAL_COLORS = ['#f9c6d3', '#f4a7bb', '#fde2e8', '#f7b6c8'];
// A thin darker outline, so a pale petal still shows on a light poster.
const PETAL_EDGE = 'rgba(168, 64, 98, 0.5)';
const LEAF_COLORS = ['#d9622b', '#b5452a', '#e8a33d', '#8a5a2b', '#c4492f'];
// The part of a rim sprite's radius taken by the dot it outlines.
const RIM_INNER = 0.5;

const rand = (min, max) => min + Math.random() * (max - min);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export const useReducedMotion = () => useMediaQuery('(prefers-reduced-motion: reduce)', { noSsr: true });

// Keeps a flipping shape from collapsing to an invisible line.
const squash = (value) => (value < 0 ? Math.min(value, -0.1) : Math.max(value, 0.1));

const wrapX = (p, width, margin) => {
    if (p.x > width + margin) p.x = -margin;
    else if (p.x < -margin) p.x = width + margin;
};

const wrapY = (p, height, margin) => {
    if (p.y > height + margin) p.y = -margin;
    else if (p.y < -margin) p.y = height + margin;
};

// A soft round sprite, drawn once and stamped with drawImage, is much cheaper than a gradient per particle.
const makeGlow = (rgb, size = 64) => {
    const sprite = document.createElement('canvas');
    sprite.width = size;
    sprite.height = size;
    const ctx = sprite.getContext('2d');
    if (!ctx) return sprite;
    const r = size / 2;
    const gradient = ctx.createRadialGradient(r, r, 0, r, r, r);
    gradient.addColorStop(0, `rgba(${rgb}, 1)`);
    gradient.addColorStop(0.35, `rgba(${rgb}, 0.45)`);
    gradient.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    return sprite;
};

// A soft dark ring, stamped just behind a pale dot so the dot still shows on a pale poster.
// It is clear in the middle, so a see-through dot is only shaded at its edge, not greyed all over.
const makeRim = (alpha, size = 32) => {
    const sprite = document.createElement('canvas');
    sprite.width = size;
    sprite.height = size;
    const ctx = sprite.getContext('2d');
    if (!ctx) return sprite;
    const r = size / 2;
    const gradient = ctx.createRadialGradient(r, r, 0, r, r, r);
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
    gradient.addColorStop(RIM_INNER * 0.8, 'rgba(0, 0, 0, 0)');
    gradient.addColorStop(RIM_INNER, `rgba(0, 0, 0, ${alpha})`);
    gradient.addColorStop((RIM_INNER + 1) / 2, `rgba(0, 0, 0, ${alpha * 0.35})`);
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    return sprite;
};

// Stamps a rim sprite around a dot of radius `r` at (x, y).
const drawRim = (ctx, rim, x, y, r) => {
    const d = (2 * r) / RIM_INNER;
    ctx.drawImage(rim, x - d / 2, y - d / 2, d, d);
};

// A cherry blossom petal: a teardrop with a small notch at the wide end.
const petalPath = (ctx, s) => {
    ctx.beginPath();
    ctx.moveTo(0, s);
    ctx.bezierCurveTo(-s * 0.9, s * 0.3, -s * 0.7, -s * 0.9, -s * 0.2, -s);
    ctx.quadraticCurveTo(0, -s * 0.75, s * 0.2, -s);
    ctx.bezierCurveTo(s * 0.7, -s * 0.9, s * 0.9, s * 0.3, 0, s);
    ctx.closePath();
};

// A simple pointed leaf, tip up, `s` pixels long.
const leafPath = (ctx, s) => {
    const half = s / 2;
    ctx.beginPath();
    ctx.moveTo(0, -half);
    ctx.bezierCurveTo(s * 0.42, -half * 0.55, s * 0.38, half * 0.55, 0, half);
    ctx.bezierCurveTo(-s * 0.38, half * 0.55, -s * 0.42, -half * 0.55, 0, -half);
    ctx.closePath();
};

// Each effect: how many particles per screen area (`density` px^2 each, capped at `max`),
// a shared wind drift in px/s, and how to create, move and draw one particle.
const EFFECTS = {
    winter: {
        density: 9000,
        max: 160,
        min: 12,
        wind: 10,
        fill: '#fff',
        setup: () => ({ glow: makeGlow('255, 255, 255'), rim: makeRim(0.35) }),
        create: (width, height) => {
            const blurred = Math.random() < 0.06;
            const depth = Math.random();
            return {
                x: rand(0, width),
                y: rand(0, height),
                r: blurred ? rand(4, 6.5) : 1.5 + depth * 3,
                alpha: blurred ? rand(0.15, 0.3) : 0.55 + depth * 0.45,
                speed: blurred ? rand(55, 75) : 18 + depth * 40,
                sway: rand(6, 20),
                swayRate: rand(0.4, 1.1),
                phase: rand(0, TAU),
                blurred,
            };
        },
        update: (p, dt, time, width, height, wind) => {
            p.y += p.speed * dt;
            p.x += (wind * (0.5 + p.r / 7) + Math.sin(time * p.swayRate + p.phase) * p.sway) * dt;
            if (p.y - p.r > height) {
                p.y = -p.r;
                p.x = rand(0, width);
            }
            wrapX(p, width, p.r);
        },
        draw: (ctx, p, time, assets) => {
            ctx.globalAlpha = p.alpha;
            if (p.blurred) {
                const d = p.r * 4;
                ctx.drawImage(assets.glow, p.x - d / 2, p.y - d / 2, d, d);
                return;
            }
            drawRim(ctx, assets.rim, p.x, p.y, p.r);
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, TAU);
            ctx.fill();
        },
    },
    spring: {
        density: 20000,
        max: 35,
        min: 6,
        wind: 12,
        create: (width, height) => ({
            x: rand(-0.2 * width, width),
            y: rand(0, height),
            size: rand(6, 10),
            vx: rand(14, 32),
            vy: rand(22, 42),
            angle: rand(0, TAU),
            spin: rand(-1.4, 1.4),
            flip: rand(0, TAU),
            flipRate: rand(1.5, 3.2),
            sway: rand(8, 18),
            swayRate: rand(0.6, 1.3),
            phase: rand(0, TAU),
            color: pick(PETAL_COLORS),
            alpha: rand(0.75, 0.95),
        }),
        update: (p, dt, time, width, height, wind) => {
            p.x += (p.vx + wind + Math.sin(time * p.swayRate + p.phase) * p.sway) * dt;
            p.y += (p.vy + Math.cos(time * p.swayRate + p.phase) * p.sway * 0.4) * dt;
            p.angle += p.spin * dt;
            p.flip += p.flipRate * dt;
            const margin = p.size * 2;
            if (p.y - margin > height || p.x - margin > width) {
                p.y = -margin;
                p.x = rand(-0.3 * width, width);
            }
        },
        draw: (ctx, p) => {
            const flip = Math.cos(p.flip);
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.angle);
            ctx.scale(1, squash(flip));
            ctx.globalAlpha = p.alpha * (0.7 + 0.3 * Math.abs(flip));
            ctx.fillStyle = p.color;
            petalPath(ctx, p.size);
            ctx.fill();
            ctx.strokeStyle = PETAL_EDGE;
            ctx.lineWidth = 0.75;
            ctx.stroke();
            ctx.restore();
        },
    },
    summer: {
        density: 15000,
        max: 45,
        min: 8,
        wind: 0,
        fill: '#fff4c2',
        setup: () => ({
            glows: [makeGlow('255, 214, 102'), makeGlow('255, 176, 59')],
            rim: makeRim(0.3),
        }),
        create: (width, height) => ({
            x: rand(0, width),
            y: rand(0, height),
            heading: rand(0, TAU),
            speed: rand(8, 20),
            turnRate: rand(0.3, 0.8),
            turnPhase: rand(0, TAU),
            // Radius of the bright core in px; the glow around it is ten times as wide.
            size: rand(2, 3.5),
            pulseRate: rand(0.8, 1.8),
            phase: rand(0, TAU),
            glow: Math.floor(Math.random() * 2),
        }),
        update: (p, dt, time, width, height) => {
            // Two out-of-step sine waves give a smooth, aimless wander.
            const turn = 0.9 * Math.sin(time * p.turnRate + p.turnPhase)
                + 0.5 * Math.sin(time * p.turnRate * 2.3 + p.phase);
            p.heading += turn * dt;
            p.x += Math.cos(p.heading) * p.speed * dt;
            p.y += Math.sin(p.heading) * p.speed * dt;
            wrapX(p, width, 20);
            wrapY(p, height, 20);
        },
        draw: (ctx, p, time, assets) => {
            const glow = ((Math.sin(time * p.pulseRate + p.phase) + 1) / 2) ** 2;
            const d = p.size * 10;
            ctx.globalAlpha = 0.25 + glow * 0.5;
            ctx.drawImage(assets.glows[p.glow], p.x - d / 2, p.y - d / 2, d, d);
            // Never fully dark, so a firefly stays visible between pulses.
            ctx.globalAlpha = 0.5 + glow * 0.5;
            drawRim(ctx, assets.rim, p.x, p.y, p.size);
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, TAU);
            ctx.fill();
        },
    },
    autumn: {
        density: 24000,
        max: 30,
        min: 5,
        wind: 16,
        create: (width, height) => ({
            x: rand(0, width),
            y: rand(0, height),
            size: rand(10, 18),
            speed: rand(28, 50),
            sway: rand(18, 40),
            swayRate: rand(0.5, 1.1),
            phase: rand(0, TAU),
            angle: rand(0, TAU),
            spin: rand(-1, 1),
            flip: rand(0, TAU),
            flipRate: rand(0.8, 2),
            color: pick(LEAF_COLORS),
            alpha: rand(0.8, 0.95),
        }),
        update: (p, dt, time, width, height, wind) => {
            const swing = time * p.swayRate + p.phase;
            p.x += (wind + Math.sin(swing) * p.sway) * dt;
            p.y += p.speed * dt;
            p.angle += (p.spin + Math.cos(swing) * 0.8) * dt;
            p.flip += p.flipRate * dt;
            if (p.y - p.size > height) {
                p.y = -p.size;
                p.x = rand(0, width);
            }
            wrapX(p, width, p.size);
        },
        draw: (ctx, p) => {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.angle);
            ctx.scale(squash(Math.cos(p.flip)), 1);
            ctx.globalAlpha = p.alpha;
            ctx.fillStyle = p.color;
            leafPath(ctx, p.size);
            ctx.fill();
            // Midrib, running on past the base as a short stem.
            ctx.beginPath();
            ctx.moveTo(0, -p.size * 0.42);
            ctx.lineTo(0, p.size * 0.62);
            ctx.strokeStyle = 'rgba(60, 30, 10, 0.55)';
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.restore();
        },
    },
};

// Roughly half as many particles on narrow screens.
const particleCount = (effect, width, height) => {
    const scale = width < 600 ? 0.5 : 1;
    return Math.max(effect.min, Math.round(Math.min(effect.max, (width * height) / effect.density) * scale));
};

function SeasonCanvas({ season }) {
    const canvasRef = useRef(null);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas && canvas.getContext('2d');
        if (!ctx) return undefined;

        const effect = EFFECTS[season];
        const assets = effect.setup ? effect.setup() : {};
        let particles = [];
        let width = 0;
        let height = 0;
        let ratio = 0;
        let frame = 0;
        let last = 0;
        let time = 0;

        const resize = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const w = canvas.clientWidth || window.innerWidth;
            const h = canvas.clientHeight || window.innerHeight;
            if (w === width && h === height && dpr === ratio) return;
            width = w;
            height = h;
            ratio = dpr;
            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            // Keep the particles already on screen; ones now out of bounds wrap or recycle on their next step.
            const target = particleCount(effect, width, height);
            particles = particles.slice(0, target);
            while (particles.length < target) particles.push(effect.create(width, height));
        };

        const tick = (now) => {
            frame = requestAnimationFrame(tick);
            const dt = last ? Math.min((now - last) / 1000, MAX_STEP) : 0;
            last = now;
            time += dt;
            const wind = effect.wind * (0.6 + 0.4 * Math.sin(time * 0.13));
            ctx.clearRect(0, 0, width, height);
            if (effect.fill) ctx.fillStyle = effect.fill;
            particles.forEach((p) => {
                effect.update(p, dt, time, width, height, wind);
                effect.draw(ctx, p, time, assets);
            });
            ctx.globalAlpha = 1;
        };

        const start = () => {
            if (frame || document.hidden) return;
            last = 0;
            frame = requestAnimationFrame(tick);
        };

        const stop = () => {
            cancelAnimationFrame(frame);
            frame = 0;
        };

        const onVisibility = () => (document.hidden ? stop() : start());

        resize();
        start();
        // Watching the canvas itself also catches a scrollbar appearing, which a window resize would miss.
        const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
        if (observer) observer.observe(canvas);
        else window.addEventListener('resize', resize);
        document.addEventListener('visibilitychange', onVisibility);
        const fade = requestAnimationFrame(() => setVisible(true));

        return () => {
            stop();
            cancelAnimationFrame(fade);
            if (observer) observer.disconnect();
            else window.removeEventListener('resize', resize);
            document.removeEventListener('visibilitychange', onVisibility);
        };
    }, [season]);

    return (
        <Box
            component="canvas"
            ref={canvasRef}
            aria-hidden="true"
            sx={{
                position: 'fixed',
                inset: 0,
                width: '100%',
                height: '100%',
                display: 'block',
                pointerEvents: 'none',
                // In the background: behind images, text and every overlay, so it only shows over
                // the page background (the body's background is painted below negative z-indexes).
                zIndex: -1,
                opacity: visible ? 1 : 0,
                transition: 'opacity 1s ease-in-out',
            }}
        />
    );
}

function SeasonalEffect() {
    const { activeSeason } = useSeason();
    const reducedMotion = useReducedMotion();
    if (!activeSeason || reducedMotion) return null;
    // Keyed by season so a change tears the old animation down and fades the new one in.
    return <SeasonCanvas key={activeSeason} season={activeSeason} />;
}

export default observer(SeasonalEffect);
