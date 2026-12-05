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
    let W = 0;
    let H = 0;
    let raf = 0;
    let last = performance.now();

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
      const ease = 1 - Math.exp(-3 * dt);
      const s = live.current.spec;

      // ease toward the target sky
      const bg = hex(s.bg);
      cur.bg = cur.bg.map((v, i) => v + (bg[i] - v) * ease);
      s.ramp.forEach((c, k) => {
        const t = hex(c);
        cur.ramp[k] = cur.ramp[k].map((v, i) => v + (t[i] - v) * ease);
      });
      cur.angle += (s.angle - cur.angle) * ease;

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

      for (let j = -N; j <= N; j++) {
        for (let i = -N; i <= N; i++) {
          const x = W / 2 + (i * cosA - j * sinA) * pitch;
          const y = H / 2 + (i * sinA + j * cosA) * pitch;
          if (x < -pitch || x > W + pitch || y < -pitch || y > H + pitch) continue;
          const nx = x / B;
          const ny = y / B;
          let v =
            0.5 +
            0.22 * Math.sin((nx * 1.7 + ny * 2.3) * 2.2 + t * 1.1) +
            0.18 * Math.sin((ny * 1.4 - nx * 2.6) * 2.0 + t * 0.9 + 1.7) +
            0.16 * Math.sin(Math.hypot(nx - 0.55, ny - 0.5) * 4.2 - t);
          v = smooth(0.12, 0.88, v);
          let calm = 0;
          for (const q of quiet) {
            const dx = Math.max(q[0] - x, 0, x - q[2]);
            const dy = Math.max(q[1] - y, 0, y - q[3]);
            calm = Math.max(calm, 1 - smooth(0, fade, Math.hypot(dx, dy)));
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
