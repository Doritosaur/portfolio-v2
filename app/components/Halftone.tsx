"use client";

import { useEffect, useRef, type RefObject } from "react";

interface Props {
  seed: number;
  /** Cloud and plane colour for the current sky. */
  cloud: string;
  /** 0..1 star density for the current sky. */
  stars: number;
  /** Screen rect of the description text; clouds keep clear of it so it stays readable. */
  zone: RefObject<DOMRect | null>;
  /** Screen rect of the footer photo while it is showing; clouds and the plane stay off it. */
  photo: RefObject<DOMRect | null>;
  /** Screen rects of the menu, mobile chips and header controls; clouds keep clear of them. */
  chrome: RefObject<DOMRect[]>;
}

interface Cloud {
  x: number; // centre, fraction of width
  y: number; // flat base line, fraction of height
  w: number; // width, fraction of the size basis
  speed: number; // drift speed
  /** Puffs resting on the base line: offset and radius, as fractions of the size basis. */
  puffs: { dx: number; r: number; up: number }[];
}

const SPRITE = 72; // sprite is SPRITE x SPRITE dots
const BREAKPOINT = 720;
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

// Deterministic 0..1 noise so shapes stay the same between renders.
const rnd = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// Five cumulus clouds: x, base line, width.
const CLOUD_SPECS: [number, number, number][] = [
  [0.3, 0.1, 0.17],
  [0.84, 0.17, 0.2],
  [0.14, 0.4, 0.21],
  [0.86, 0.62, 0.36],
  [0.66, 0.76, 0.17],
];

// A cumulus: a row of overlapping puffs that are biggest in the middle, all sitting on one flat base,
// with a couple of rounder puffs stacked on top as the crown.
const CLOUDS: Cloud[] = CLOUD_SPECS.map(([x, y, w], c) => {
  const n = 5 + Math.floor(rnd(c * 9 + 1) * 2);
  const rMax = w * 0.3;
  const row = Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    const swell = Math.pow(Math.sin(Math.PI * (0.1 + 0.8 * t)), 1.3); // 0..1, peaks mid-cloud
    return {
      dx: (t - 0.5) * w * 0.74 + (rnd(c * 40 + i * 3) - 0.5) * w * 0.05,
      r: rMax * (0.38 + 0.62 * swell) * (0.88 + 0.24 * rnd(c * 40 + i * 3 + 1)),
      up: 0,
    };
  });
  const crown = [-0.07, 0.09].map((o, k) => ({
    dx: (o + (rnd(c * 17 + k) - 0.5) * 0.04) * w,
    r: rMax * (0.62 - 0.12 * k),
    up: rMax * (0.62 + 0.18 * k),
  }));
  return { x, y, w, speed: 2.5 + rnd(c * 5 + 2) * 4, puffs: [...row, ...crown] };
});

// A B-2 flying wing seen from above, nose up. The planform is drawn with x across the span
// (half-span = 1) and y back from the nose, then turned into sprite units with the nose pointing
// right; the renderer rotates it nose-up. The sawtooth trailing edge is what makes it read as a B-2.
const SPAN = 29;
const toSprite = (pts: [number, number][]): [number, number][] =>
  pts.map(([x, y]) => [-(y - 0.42) * SPAN, x * SPAN]);
const HALF: [number, number][] = [
  [0, 0], [1, 0.65], [0.97, 0.71], [0.66, 0.53], [0.46, 0.7], [0.26, 0.56], [0, 0.82],
];
const WING_R = toSprite(HALF);
const WING_L = toSprite(HALF.map(([x, y]) => [-x, y]));
const RIDGE = toSprite([[0, 0.03], [0.12, 0.2], [0.13, 0.5], [0, 0.66], [-0.13, 0.5], [-0.12, 0.2]]);
const COCKPIT = toSprite([[0, 0.08], [0.05, 0.13], [0, 0.16], [-0.05, 0.13]]);
const MAX_BANK = 0.3; // radians; more than this and the wingtips leave the sprite

export default function Halftone(props: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef(props);

  useEffect(() => {
    live.current = props;
  });

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const off = document.createElement("canvas");
    off.width = off.height = SPRITE;
    const octx = off.getContext("2d", { willReadFrequently: true });
    if (!octx) return;

    let W = 0;
    let H = 0;
    let raf = 0;
    let last = performance.now();
    let grid = new Float32Array(0);
    const cl = hex(live.current.cloud);
    let starsCur = live.current.stars;
    let lift = 0; // how far the plane has risen to clear the footer photo
    const starField = Array.from({ length: 140 }, (_, i) => ({
      x: rnd(i * 3 + 1),
      y: Math.pow(rnd(i * 3 + 2), 1.4) * 0.62,
      r: 0.5 + rnd(i * 3 + 3) * 0.9,
      p: rnd(i * 7) * 6.28,
    }));

    // bomber state: bank angle, offset from its resting spot (in sprite cells), the entry climb,
    // and a short climb-and-turn when the scene changes
    const plane = { bank: 0, dx: 0, dy: 0, enter: reduced ? 0 : 1, kick: 0, seed: live.current.seed };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden) {
        last = now;
        return;
      }
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const { seed, cloud, stars, zone, photo, chrome } = live.current;
      const tz = zone.current;
      const ph = photo.current;
      const e3 = 1 - Math.exp(-3 * dt);
      const ct = hex(cloud);
      for (let k = 0; k < 3; k++) cl[k] += (ct[k] - cl[k]) * e3;
      starsCur += (stars - starsCur) * e3;
      lift += ((ph && W >= BREAKPOINT ? 0.13 : 0) - lift) * (1 - Math.exp(-2 * dt));
      const ease = 1 - Math.exp(-4 * dt);
      const small = W < BREAKPOINT;
      const t = reduced ? 0 : now / 1000;

      ctx.clearRect(0, 0, W, H);

      // dots take the sky's cloud colour; stars fade in on skies that have them
      const tint = `${Math.round(cl[0])},${Math.round(cl[1])},${Math.round(cl[2])}`;
      const starAlpha = starsCur;
      if (starAlpha > 0.01) {
        for (const st of starField) {
          const tw = reduced ? 1 : 0.55 + 0.45 * Math.sin(now / 1200 + st.p);
          ctx.fillStyle = `rgba(${tint},${(starAlpha * tw).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(st.x * W, st.y * H, st.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // ---- clouds: a very fine dot matrix, cloud density sets each dot's size ----
      const B = small ? Math.min(H, W * 1.5) : H;
      const cell = small ? 4 : 5;
      const cols = Math.ceil(W / cell) + 1;
      const rows = Math.ceil(H / cell) + 1;
      if (grid.length !== cols * rows) grid = new Float32Array(cols * rows);
      grid.fill(0);

      for (let ci = 0; ci < CLOUDS.length; ci++) {
        if (small && ci === CLOUDS.length - 1) continue; // no room for it above the text on phones
        const c = CLOUDS[ci];
        const cx = c.x * W + Math.sin(t * c.speed * 0.012 + c.w * 90) * 44;
        const base = c.y * H;
        const soft = Math.max(cell * 1.5, c.w * B * 0.03); // how crisply the flat base is cut
        for (const pf of c.puffs) {
          const r = pf.r * B;
          const px = cx + pf.dx * B;
          const py = base - r * 0.8 - pf.up * B; // puffs rest on the base line; the crown sits higher
          const i0 = Math.max(0, Math.floor((px - r) / cell));
          const i1 = Math.min(cols - 1, Math.ceil((px + r) / cell));
          const j0 = Math.max(0, Math.floor((py - r) / cell));
          const j1 = Math.min(rows - 1, Math.ceil((base + soft) / cell));
          const r2 = 1 / (r * r);
          for (let j = j0; j <= j1; j++) {
            const y = (j + 0.5) * cell;
            const below = y - base; // > 0 under the base line: fade to nothing so the base stays flat
            const cut = below > 0 ? Math.max(0, 1 - below / soft) : 1;
            if (cut === 0) continue;
            // a little less dense toward the underside gives the cloud some volume
            const lift = Math.min(1, Math.max(0, (base - y) / (c.w * B * 0.2)));
            const shade = (0.8 + 0.2 * lift) * cut;
            const dy = y - py;
            for (let i = i0; i <= i1; i++) {
              const dx = (i + 0.5) * cell - px;
              const f = 1 - (dx * dx + dy * dy) * r2;
              if (f > 0) grid[j * cols + i] += f * shade;
            }
          }
        }
      }

      // ---- the bomber's flight: each scene gives it a resting spot; it glides there, banking
      // into the turn, with a brief climb as it sets off ----
      if (seed !== plane.seed) {
        plane.seed = seed;
        if (!reduced) plane.kick = 1;
      }
      const dxT = (rnd(seed * 3.3) - 0.5) * 20;
      const dyT = (rnd(seed * 5.1) - 0.5) * 8;
      const glide = reduced ? 1 : 1 - Math.exp(-1.6 * dt); // a heavy aircraft: slow to settle
      const vx = (dxT - plane.dx) * 1.6; // cells per second, sideways
      plane.dx += (dxT - plane.dx) * glide;
      plane.dy += (dyT - plane.dy) * glide;
      const bankT = Math.max(-MAX_BANK, Math.min(MAX_BANK, vx * 0.05));
      plane.bank += (bankT - plane.bank) * (reduced ? 1 : ease);
      plane.enter = Math.max(0, plane.enter - dt / 1.8);
      plane.kick = Math.max(0, plane.kick - dt / 1.4);
      const climb = Math.sin((1 - plane.kick) * Math.PI) * (plane.kick > 0 ? 6 : 0);
      const bob = Math.sin(t * 1.1) * 1.6;
      const sway = Math.sin(t * 0.5) * 0.04;
      const bank = Math.max(-MAX_BANK, Math.min(MAX_BANK, plane.bank + sway));

      // Clouds never touch the bomber: keep a clear zone that follows it, thinning out at the edge.
      const sc = small ? 3.4 : 4;
      const fly = Math.pow(plane.enter, 2.2); // rises in from below on first load
      const pcx = W / 2 + plane.dx * sc;
      const pcy = H * (0.42 - lift) + (plane.dy - climb + bob + fly * 60) * sc;
      const pr = 31 * sc + 22;
      const fade = cell * 9;

      const rects: { left: number; top: number; right: number; bottom: number; m: number }[] = [];
      if (tz) rects.push({ left: tz.left, top: tz.top, right: tz.right, bottom: tz.bottom, m: 16 });
      for (const r of chrome.current) {
        rects.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom, m: 14 });
      }
      // With the footer photo up, no clouds anywhere in the bottom band of the screen.
      if (ph) rects.push({ left: -1e4, top: ph.top - 40, right: 1e4, bottom: H + 200, m: 30 });

      // Dots stay close to full size so the gaps between them are hairlines.
      ctx.fillStyle = `rgba(${tint},0.95)`;
      ctx.beginPath();
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          let v = grid[j * cols + i] + (rnd(i * 7.13 + j * 13.7) - 0.5) * 0.1;
          if (v < 0.28) continue;
          const x = (i + 0.5) * cell;
          const y = (j + 0.5) * cell;
          const d = Math.hypot(x - pcx, y - pcy);
          if (d < pr) continue;
          const f = Math.min(1, (d - pr) / fade);
          v *= f * f * (3 - 2 * f);
          for (const q of rects) {
            const dxr = Math.max(q.left - q.m - x, 0, x - (q.right + q.m));
            const dyr = Math.max(q.top - q.m - y, 0, y - (q.bottom + q.m));
            const g = Math.min(1, Math.hypot(dxr, dyr) / fade);
            v *= g * g * (3 - 2 * g);
          }
          if (v < 0.28) continue;
          const k = Math.min(1, (v - 0.28) / 0.45);
          const r = cell * 0.5 * (0.35 + 0.63 * Math.pow(k, 0.6));
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, Math.PI * 2);
        }
      }
      ctx.fill();

      // ---- sprite: the bomber, drawn small and re-screened into dots ----
      // Light falls on the lowered wing as it banks; each part fades a little toward the tail.
      const lumR = Math.max(0.3, Math.min(1, 0.83 + 0.55 * bank));
      const lumL = Math.max(0.3, Math.min(1, 0.83 - 0.55 * bank));
      const shape = (pts: [number, number][], nose: number, tail: number) => {
        const g = octx.createLinearGradient(12, 0, -12, 0);
        const a = Math.round(255 * nose);
        const b = Math.round(255 * Math.max(0, tail));
        g.addColorStop(0, `rgb(${a},${a},${a})`);
        g.addColorStop(1, `rgb(${b},${b},${b})`);
        octx.fillStyle = g;
        octx.beginPath();
        octx.moveTo(pts[0][0], pts[0][1]);
        for (let k = 1; k < pts.length; k++) octx.lineTo(pts[k][0], pts[k][1]);
        octx.closePath();
        octx.fill();
      };

      octx.fillStyle = "#000";
      octx.fillRect(0, 0, SPRITE, SPRITE);
      octx.filter = "blur(0.6px)";
      octx.save();
      octx.translate(SPRITE / 2, SPRITE / 2);
      octx.rotate(-Math.PI / 2 + bank);
      shape(WING_R, lumR, lumR - 0.2);
      shape(WING_L, lumL, lumL - 0.2);
      shape(RIDGE, 1, 0.9);
      shape(COCKPIT, 0.1, 0.1);
      octx.restore();
      octx.filter = "none";

      const px = octx.getImageData(0, 0, SPRITE, SPRITE).data;
      const ox = pcx - (SPRITE * sc) / 2;
      const oy = pcy - (SPRITE * sc) / 2;
      ctx.fillStyle = `rgba(${tint},0.92)`;
      ctx.beginPath();
      for (let y = 0; y < SPRITE; y++) {
        for (let x = 0; x < SPRITE; x++) {
          const lum = px[(y * SPRITE + x) * 4] / 255;
          if (lum < 0.08) continue;
          const r = sc * 0.5 * (0.3 + 0.68 * Math.pow(lum, 0.8));
          const cx = ox + (x + 0.5) * sc;
          const cy = oy + (y + 0.5) * sc;
          ctx.moveTo(cx + r, cy);
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
        }
      }
      ctx.fill();
    };

    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="absolute inset-0 h-full w-full" />;
}
