"use client";

import { useEffect, useRef, type RefObject } from "react";
import type { SkySpec } from "../skies";

const BINS = 14;
const BREAKPOINT = 720;

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function sample(ramp: number[][], u: number) {
  const f = Math.min(0.9999, Math.max(0, u)) * (ramp.length - 1);
  const k = Math.floor(f);
  const t = f - k;
  return ramp[k].map((v, i) => Math.round(v + (ramp[k + 1][i] - v) * t));
}

/** A slowly flowing halftone field: dot size and colour both follow one smooth noise value. */
export default function Sky({ spec, zone }: { spec: SkySpec; zone: RefObject<DOMRect | null> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef({ spec, zone });

  useEffect(() => {
    live.current = { spec, zone };
  });

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d", { alpha: false });
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cur = {
      bg: hex(live.current.spec.bg),
      ramp: live.current.spec.ramp.map(hex),
      angle: live.current.spec.angle,
    };
    const xs: number[][] = Array.from({ length: BINS }, () => []);
    const ys: number[][] = Array.from({ length: BINS }, () => []);
    const rs: number[][] = Array.from({ length: BINS }, () => []);
    // Per-column sines and cosines for the two wave terms of the noise, refilled every frame.
    let sin1 = new Float64Array(0);
    let cos1 = sin1;
    let sin2 = sin1;
    let cos2 = sin1;
    let W = 0;
    let H = 0;
    let raf = 0;
    let last = performance.now();
    // With reduced motion the field is still, so it is only redrawn when something changes: a resize,
    // the text moving, or a new sky easing in.
    let dirty = true;
    let lastZone = "";

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dirty = true;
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
      const ease = 1 - Math.exp(-3 * dt);
      const s = live.current.spec;

      // Ease toward the target sky. Once a value is closer than its rounding step it snaps to the
      // target, so the easing actually finishes.
      let moving = false;
      const toward = (v: number, target: number, snap: number) => {
        const n = Math.abs(target - v) <= snap ? target : v + (target - v) * ease;
        if (n !== v) moving = true;
        return n;
      };
      const bg = hex(s.bg);
      cur.bg = cur.bg.map((v, i) => toward(v, bg[i], 0.5));
      s.ramp.forEach((c, k) => {
        const t = hex(c);
        cur.ramp[k] = cur.ramp[k].map((v, i) => toward(v, t[i], 0.5));
      });
      cur.angle = toward(cur.angle, s.angle, 1e-4);

      if (reduced) {
        const z = live.current.zone.current;
        const zoneKey = z ? `${z.left},${z.top},${z.right},${z.bottom}` : "";
        if (!dirty && !moving && zoneKey === lastZone) return;
        lastZone = zoneKey;
        dirty = false;
      }

      ctx.fillStyle = `rgb(${cur.bg.map(Math.round).join(",")})`;
      ctx.fillRect(0, 0, W, H);

      const pitch = W < BREAKPOINT ? 6 : 7.5;
      const B = Math.max(W, H);
      const t = reduced ? 2 : (now / 1000) * 0.3;
      const cosA = Math.cos(cur.angle);
      const sinA = Math.sin(cur.angle);
      const N = Math.ceil(Math.hypot(W, H) / pitch / 2) + 1;
      for (let b = 0; b < BINS; b++) {
        xs[b].length = 0;
        ys[b].length = 0;
        rs[b].length = 0;
      }

      // Quiet zones: the dots shrink and fade near text so it always reads. Description (measured),
      // index, and the header buttons.
      const quiet: [number, number, number, number][] = [];
      const tz = live.current.zone.current;
      if (tz) quiet.push([tz.left - 20, tz.top - 20, tz.right + 20, tz.bottom + 20]);
      if (W >= BREAKPOINT) quiet.push([0, H - 500, 330, H]);
      quiet.push([0, 0, 250, 74], [W - 340, 0, W, 74]);
      const fade = 150;
      const fade2 = fade * fade;

      // The noise is three waves:
      //   0.22 sin((nx·1.7 + ny·2.3)·2.2 + 1.1t) + 0.18 sin((ny·1.4 − nx·2.6)·2.0 + 0.9t + 1.7) + 0.16 sin(r·4.2 − t)
      // The first two take a value that is linear in x and y, so linear in the grid indices i and j:
      // sin(P_i + Q_j) = sin P_i cos Q_j + cos P_i sin Q_j. P_i is tabulated once per frame and Q_j once
      // per row, which saves two Math.sin calls per dot.
      const cx = W / 2;
      const cy = H / 2;
      const pc = cosA * pitch;
      const ps = sinA * pitch;
      const k1x = (1.7 * 2.2) / B;
      const k1y = (2.3 * 2.2) / B;
      const k2x = (-2.6 * 2.0) / B;
      const k2y = (1.4 * 2.0) / B;
      const a1 = k1x * cx + k1y * cy + t * 1.1;
      const a2 = k2x * cx + k2y * cy + t * 0.9 + 1.7;
      const i1 = k1x * pc + k1y * ps;
      const i2 = k2x * pc + k2y * ps;
      const j1 = k1y * pc - k1x * ps;
      const j2 = k2y * pc - k2x * ps;
      const M = 2 * N + 1;
      if (sin1.length < M) {
        sin1 = new Float64Array(M);
        cos1 = new Float64Array(M);
        sin2 = new Float64Array(M);
        cos2 = new Float64Array(M);
      }
      for (let k = 0; k < M; k++) {
        const p1 = a1 + (k - N) * i1;
        const p2 = a2 + (k - N) * i2;
        sin1[k] = Math.sin(p1);
        cos1[k] = Math.cos(p1);
        sin2[k] = Math.sin(p2);
        cos2[k] = Math.cos(p2);
      }

      for (let j = -N; j <= N; j++) {
        const sq1 = Math.sin(j * j1);
        const cq1 = Math.cos(j * j1);
        const sq2 = Math.sin(j * j2);
        const cq2 = Math.cos(j * j2);
        for (let i = -N; i <= N; i++) {
          const x = cx + i * pc - j * ps;
          const y = cy + i * ps + j * pc;
          if (x < -pitch || x > W + pitch || y < -pitch || y > H + pitch) continue;
          const k = i + N;
          const rx = x / B - 0.55;
          const ry = y / B - 0.5;
          let v =
            0.5 +
            0.22 * (sin1[k] * cq1 + cos1[k] * sq1) +
            0.18 * (sin2[k] * cq2 + cos2[k] * sq2) +
            0.16 * Math.sin(Math.sqrt(rx * rx + ry * ry) * 4.2 - t);
          v = smooth(0.12, 0.88, v);
          // Only dots within `fade` of a quiet zone are calmed; the rest skip the distance math.
          let calm = 0;
          for (const q of quiet) {
            const dx = Math.max(q[0] - x, 0, x - q[2]);
            if (dx >= fade) continue;
            const dy = Math.max(q[1] - y, 0, y - q[3]);
            if (dy >= fade) continue;
            const d2 = dx * dx + dy * dy;
            if (d2 >= fade2) continue;
            calm = Math.max(calm, 1 - smooth(0, fade, Math.sqrt(d2)));
          }
          v *= 1 - 0.9 * calm;
          const bin = Math.min(BINS - 1, Math.floor(v * BINS));
          xs[bin].push(x);
          ys[bin].push(y);
          rs[bin].push(pitch * 0.5 * (0.1 + 0.95 * Math.pow(v, 0.85)));
        }
      }

      for (let b = 0; b < BINS; b++) {
        if (!xs[b].length) continue;
        const c = sample(cur.ramp, (b + 0.5) / BINS);
        ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
        ctx.beginPath();
        for (let k = 0; k < xs[b].length; k++) {
          ctx.moveTo(xs[b][k] + rs[b][k], ys[b][k]);
          ctx.arc(xs[b][k], ys[b][k], rs[b][k], 0, Math.PI * 2);
        }
        ctx.fill();
      }
    };

    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="absolute inset-0 h-full w-full" />;
}
