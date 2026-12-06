"use client";

import Image from "next/image";
import { Fragment, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { hero, skills, skillsByPriority } from "../content";
import { buildScenes, tenure, type Scene as SceneData } from "../scenes";
import { play, setSound, soundOn, subscribe } from "../sound";
import Halftone from "./Halftone";
import Sky from "./Sky";
import { SKIES } from "../skies";

const scenes = buildScenes();

const external = { target: "_blank", rel: "noopener noreferrer" } as const;
const pill =
  "pill-tight glass flex h-8 items-center justify-center rounded-full px-3.5 text-[13px] transition-colors hover:bg-current/10";

// Pixel-stepped top edge for the footer photo, generated once so server and client agree.
const photoClip = (() => {
  const steps = 16;
  const rnd = (n: number) => {
    const x = Math.sin(n * 91.7 + 12.3) * 43758.5453;
    return x - Math.floor(x);
  };
  const pts = ["0% 100%"];
  for (let i = 0; i < steps; i++) {
    const h = 6 + Math.round(rnd(i) * 5) * 7;
    pts.push(`${((i / steps) * 100).toFixed(2)}% ${h}px`, `${(((i + 1) / steps) * 100).toFixed(2)}% ${h}px`);
  }
  pts.push("100% 100%");
  return `polygon(${pts.join(", ")})`;
})();

// A borderless round icon button: the phone row of links and the sound toggle under the header.
const bareIcon =
  "flex size-8 items-center justify-center rounded-full opacity-80 transition hover:bg-current/10 hover:opacity-100";

// GitHub and LinkedIn: the two profiles linked outside the Say hello scene.
const profiles = hero.socials.filter((x) => x.label === "GitHub" || x.label === "LinkedIn");

/** A social mark painted in the current text colour, so it follows each sky's ink. */
function InkIcon({ label }: { label: string }) {
  const mask = `url(/icons/${label.toLowerCase()}.svg) center / contain no-repeat`;
  return <span aria-hidden="true" className="size-[14px] bg-current" style={{ mask, WebkitMask: mask }} />;
}

function handle(url: string) {
  return new URL(url).pathname.split("/").filter(Boolean).pop() ?? "";
}

function Avatar({ size }: { size: number }) {
  return (
    <Image
      src="/me.jpg"
      alt=""
      width={size * 2}
      height={size * 2}
      className="shrink-0 rounded-full object-cover object-[50%_40%]"
      style={{ width: size, height: size }}
    />
  );
}

function Glyph({ scene, size = 18 }: { scene: SceneData; size?: number }) {
  if (scene.kind === "home") return <Avatar size={size} />;
  if (scene.icon) {
    return (
      <span
        className="flex shrink-0 items-center justify-center overflow-hidden"
        // Corners and inset grow with the tile, so the 40px tile on a role card matches the 18px ones.
        style={{
          width: size,
          height: size,
          background: scene.iconBg,
          borderRadius: Math.max(5, Math.round(size * 0.26)),
          padding: scene.iconBg ? Math.max(2, Math.round(size * 0.1)) : 0,
        }}
      >
        <Image src={scene.icon} alt="" width={size * 2} height={size * 2} unoptimized={scene.icon.endsWith(".svg")} className={`size-full ${scene.kind === "hello" ? "object-cover object-[50%_35%]" : "object-contain"}`} />
      </span>
    );
  }
  const hue = [...scene.label].reduce((a, c) => a + c.charCodeAt(0) * 7, 0) % 360;
  return (
    <span
      aria-hidden="true"
      className="flex size-[18px] shrink-0 items-center justify-center rounded-[5px] text-[10px] font-medium text-white"
      style={{ background: `hsl(${hue} 42% 40%)` }}
    >
      {scene.label[0]}
    </span>
  );
}

function Copy({ scene }: { scene: SceneData }) {
  const { kind, project, role } = scene;

  if (kind === "home") {
    return (
      <>
        <Image
          src="/about.jpg"
          alt="A black cat in clouds, listening to music through earbuds"
          width={736}
          height={1308}
          sizes="320px"
          // The largest thing painted on desktop first load: fetch it straight away, not after layout.
          loading="eager"
          fetchPriority="high"
          className="hide-when-short mb-3 hidden aspect-square w-full rounded-[12px] object-cover object-[50%_44%] sm:block"
        />
        {/* Phones: a small thumbnail that the heading and text wrap around. */}
        <Image
          src="/about.jpg"
          alt="A black cat in clouds, listening to music through earbuds"
          width={128}
          height={128}
          sizes="64px"
          className="float-left mr-3 mt-0.5 size-16 rounded-[10px] object-cover object-[50%_34%] sm:hidden"
        />
        <h2 className="text-[14px] font-medium tracking-[-0.01em]">I love building things with computers.</h2>
        <p className="mt-2 text-[14px] leading-[1.55] opacity-90">
          I’m Aman, a full stack engineer in Bengaluru. I build products end to end, from the
          backend to the interface, and I like turning ideas into something real: the systems behind
          an application and the details that make it feel right.
        </p>
        {/* Phones: every skill in one sideways-scrolling row. Swipes here scroll it, not the scene. */}
        <ul
          data-swipe-ignore
          aria-label="Skills"
          tabIndex={0}
          className="hide-when-short fade-x no-scrollbar -mx-5 mt-3 flex gap-1.5 overflow-x-auto px-5 clear-both sm:hidden"
        >
          {skillsByPriority.map((item) => (
            <li key={item} className="shrink-0 rounded-full border border-current/25 px-2.5 py-1 text-[11px] leading-none">
              {item}
            </li>
          ))}
        </ul>
        <div className="hide-when-short mt-4 hidden grid-cols-2 gap-x-5 gap-y-3 border-t border-current/25 pt-3 sm:grid">
          {skills.map((g) => (
            <div key={g.category}>
              <h3 className="text-[12px] font-medium">{g.category}</h3>
              <p className="mt-0.5 text-[12px] leading-snug opacity-80">{g.items.join(", ")}</p>
            </div>
          ))}
        </div>
      </>
    );
  }

  if (project) {
    return (
      <>
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-[14px] font-medium tracking-[-0.01em]">{project.title}</h2>
          <span className="text-[12px] opacity-75">{scene.note}</span>
        </div>
        <p className="mt-2 text-[14px] leading-[1.55] opacity-90">{project.longDescription}</p>
        {project.tags.length > 0 && (
          <p className="mt-3 border-t border-current/30 pt-3 text-[12px] opacity-80">
            {project.tags.join(", ")}
          </p>
        )}
        {project.link && (
          <a href={project.link} {...external} className={`${pill} mt-3 w-fit gap-2`}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="4" width="18" height="16" rx="2.5" />
              <path d="M3 9h18" />
            </svg>
            Open app
            <span aria-hidden="true">↗</span>
          </a>
        )}
      </>
    );
  }

  if (role) {
    return (
      <div className="glass rounded-[20px] p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <Glyph scene={scene} size={40} />
          <div className="min-w-0">
            <h2 className="text-[14px] font-medium tracking-[-0.01em]">{role.company}</h2>
            <p className="text-[12px] opacity-75">{role.role}</p>
          </div>
        </div>
        <p className="mt-3 text-[14px] leading-[1.55] opacity-90">{role.summary}</p>
        <p className="mt-3 flex justify-between gap-4 border-t border-current/25 pt-3 text-[12px]">
          <span>{role.period}</span>
          <span className="opacity-75">{tenure(role.period, new Date())}</span>
        </p>
      </div>
    );
  }

  return null;
}

// Turns interface sounds on and off. In the header on desktop; on phones the header has no room for it
// without cutting off the name, so it sits in the row of icons just below.
function SoundToggle({ on, className, style }: { on: boolean; className: string; style?: CSSProperties }) {
  return (
    <button
      type="button"
      onClick={() => {
        setSound(!on);
        if (!on) play("tick");
      }}
      style={style}
      className={className}
      aria-label="Sound"
      aria-pressed={on}
      title={on ? "Sound on" : "Sound off"}
    >
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" stroke="none" />
        {on ? (
          <>
            <path d="M15.5 9.2a4 4 0 0 1 0 5.6" />
            <path d="M18.2 6.6a7.6 7.6 0 0 1 0 10.8" />
          </>
        ) : (
          <path d="M16 9.5l5 5M21 9.5l-5 5" />
        )}
      </svg>
    </button>
  );
}

export default function Scene() {
  const [id, setId] = useState("home");
  const index = Math.max(0, scenes.findIndex((s) => s.id === id));
  const scene = scenes[index];
  const hello = scene.kind === "hello";

  // Live preview of the project in the middle of the screen; collapsed until the visitor opens it.
  const [preview, setPreview] = useState(false);
  const previewLink = scene.project?.link;
  const previewRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  // Focus moves into the modal when it opens. The "Click here to preview" button is unmounted while
  // the modal is open, so on close focus goes to the freshly rendered button, after React renders it.
  useEffect(() => {
    if (preview) closeRef.current?.focus();
  }, [preview]);
  const closePreview = () => {
    play("close");
    setPreview(false);
    requestAnimationFrame(() => previewRef.current?.focus());
  };
  const trapTab = (e: React.KeyboardEvent) => {
    if (e.key !== "Tab") return;
    const items = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>("a[href],button,iframe") ?? []);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };
  // Measured once on the client. Only the preview modal uses it, and that never renders on the
  // server, so the server's 0 can't cause a hydration mismatch.
  const [barWidth] = useState(() => {
    if (typeof document === "undefined") return 0;
    const probe = document.createElement("div");
    probe.style.cssText = "position:absolute;visibility:hidden;width:100px;height:100px;overflow:scroll";
    document.body.appendChild(probe);
    const w = probe.offsetWidth - probe.clientWidth;
    probe.remove();
    return w;
  });

  const sky = SKIES[scene.sky];

  // False until the visitor first changes scene. Until then the scene card shows without its
  // fade-in (so the text is painted on first load) and the footer photo isn't downloaded.
  const [moved, setMoved] = useState(false);

  // Interface sounds, off by default. The server always renders "off", so hydration matches.
  const sound = useSyncExternalStore(subscribe, soundOn, () => false);

  const select = (next: string) => {
    if (next !== id) play("whoosh");
    setId(next);
    setMoved(true);
    setPreview(false);
    history.replaceState(null, "", location.pathname + location.search + (next === "home" ? "" : `#${next}`));
  };
  const step = (by: number) => select(scenes[(index + by + scenes.length) % scenes.length].id);

  // Open on the scene named in the URL hash, and follow manual hash edits.
  useEffect(() => {
    const read = () => {
      const h = location.hash.slice(1);
      setId(scenes.some((s) => s.id === h) ? h : "home");
      setPreview(false);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  // Arrow keys, wheel and swipe all move through the index.
  const wheel = useRef({ acc: 0, until: 0, last: 0 });
  // Where a touch started, and whether it started on a sideways-scrolling row.
  const touch = useRef<{ x: number; y: number; row: boolean } | null>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (preview) {
        if (e.key === "Escape") closePreview();
        return;
      }
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const by = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
      if (!by) return;
      e.preventDefault();
      step(by);
    };
    const onWheel = (e: WheelEvent) => {
      if (preview) return;
      // Let a scrollable list (the index on short windows) scroll instead of changing the scene.
      const list = (e.target as Element | null)?.closest?.("nav, [data-swipe-ignore]");
      if (list && list.scrollHeight > list.clientHeight + 1) return;
      const w = wheel.current;
      const now = performance.now();
      const gap = now - w.last;
      w.last = now;
      // One gesture moves one scene: while events keep arriving (trackpad inertia), stay locked
      // until they stop for a moment; a pause also clears any small leftover scroll.
      if (now < w.until) {
        w.until = now + 300;
        return;
      }
      if (gap > 250) w.acc = 0;
      w.acc += e.deltaY;
      if (Math.abs(w.acc) < 60) return;
      step(w.acc > 0 ? 1 : -1);
      w.acc = 0;
      w.until = now + 650;
    };
    const onStart = (e: TouchEvent) => {
      const row = !!(e.target as Element | null)?.closest?.("[data-swipe-ignore]");
      touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, row };
    };
    const onEnd = (e: TouchEvent) => {
      if (preview) return;
      const t0 = touch.current;
      touch.current = null;
      if (!t0) return;
      const dx = e.changedTouches[0].clientX - t0.x;
      const dy = e.changedTouches[0].clientY - t0.y;
      const sideways = Math.abs(dx) > Math.abs(dy);
      // Sideways-scrolling rows (skill chips, the scene strip) keep their sideways swipes.
      if (sideways && t0.row) return;
      const d = sideways ? dx : dy;
      if (Math.abs(d) > 50) step(d < 0 ? 1 : -1);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchend", onEnd, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchend", onEnd);
    };
  });

  // Keep the active chip centred in the mobile strip. Scroll the strip itself:
  // scrollIntoView would also shift the fixed page behind it.
  const chips = useRef<HTMLDivElement>(null);

  // Tell the cloud layer where the description sits so clouds never drift behind it.
  const textRef = useRef<HTMLElement>(null);
  const zone = useRef<DOMRect | null>(null);

  // The menu (desktop index or mobile chips) and header controls are kept clear of clouds too.
  const navRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const profilesRef = useRef<HTMLDivElement>(null);
  const chrome = useRef<DOMRect[]>([]);
  useEffect(() => {
    const measure = () => {
      const found: DOMRect[] = [];
      const add = (el: Element | null | undefined) => {
        const r = el?.getBoundingClientRect();
        if (r && r.width > 0 && r.height > 0) found.push(r);
      };
      add(navRef.current);
      add(chips.current);
      add(previewRef.current);
      add(profilesRef.current);
      for (const c of Array.from(headerRef.current?.children ?? [])) add(c);
      chrome.current = found;
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [id, preview]);

  // Footer photo rect (matches the CSS: portrait, centred, 46vh tall, 40vh on phones).
  const photo = useRef<DOMRect | null>(null);
  useEffect(() => {
    const measure = () => {
      if (!hello) {
        photo.current = null;
        return;
      }
      const w = window.innerWidth;
      const h = window.innerHeight;
      const ph = h * (w < 640 ? 0.4 : 0.46);
      const pw = w < 640 ? w : (ph * 928) / 1232;
      photo.current = new DOMRect((w - pw) / 2, h - ph, pw, ph);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [hello]);
  useEffect(() => {
    const measure = () => {
      zone.current = textRef.current?.getBoundingClientRect() ?? null;
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [id]);
  useEffect(() => {
    const row = chips.current;
    const chip = row?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!row || !chip) return;
    row.scrollTo({
      left: chip.offsetLeft - (row.clientWidth - chip.clientWidth) / 2,
      behavior: "smooth",
    });
  }, [id]);

  // Text, glass and scrims all follow the sky's ink and paper colours.
  const vars = { "--bg": sky.bg, "--fg": sky.fg } as CSSProperties;
  const d = (s: number) => ({ "--d": `${s}s` }) as CSSProperties;

  return (
    <div
      className="sky on-dots fixed inset-0 overflow-hidden"
      style={vars}
      data-moved={moved || undefined}
      // Every button and link gives a soft tick when pressed (if sound is on).
      onClickCapture={(e) => {
        if ((e.target as Element).closest?.("a, button")) play("tick");
      }}
    >
      <Sky spec={sky} zone={zone} />
      <div
        className="footer-photo"
        aria-hidden="true"
        style={
          {
            clipPath: photoClip,
            transform: hello ? "none" : "translateY(105%)",
            // Fetch the photo only once it could be needed: on "Say hello", or once the visitor starts
            // moving between scenes (so it's ready by the time they get there).
            "--photo": hello || moved ? 'url("/footer.jpg")' : "none",
          } as CSSProperties
        }
      />

      <div className="halftone-in absolute inset-0">
        <Halftone seed={scene.seed} cloud={sky.cloud} stars={sky.stars} zone={zone} photo={photo} chrome={chrome} />
      </div>
      <div className="grain" />

      {/* Everything behind the preview modal is inert while it is open, so focus can't wander
          behind the overlay. */}
      <div className="contents" inert={preview}>
      <header ref={headerRef} className="absolute inset-x-5 top-5 z-20 flex items-center justify-between sm:inset-x-7 sm:top-6">
        <button
          type="button"
          onClick={() => select("home")}
          style={d(0.3)}
          className="intro flex min-w-0 items-center gap-2 text-[14px] font-medium tracking-[-0.02em]"
          aria-label="Aman Adhikari, back to the start"
        >
          <Glyph scene={scenes[0]} size={24} />
          <span className="truncate max-[359px]:hidden">{hero.name}</span>
        </button>
        <div className="flex shrink-0 items-center gap-2">
          <SoundToggle on={sound} style={d(0.32)} className={`intro ${pill} w-8 px-0! max-sm:hidden!`} />
          <a href={hero.resumeLink} {...external} style={d(0.38)} className={`intro ${pill}`}>
            Resume
          </a>
          <button
            type="button"
            onClick={() => select(hello ? "home" : "hello")}
            style={d(0.44)}
            className={`intro ${pill}`}
          >
            {hello ? (
              <>
                <span className="sm:hidden" aria-hidden="true">← Back</span>
                <span className="max-sm:sr-only">Back to the sky</span>
              </>
            ) : (
              "Say hello"
            )}
          </button>
        </div>
      </header>

      {/* Phones: GitHub, LinkedIn and the sound toggle as small icons under the header (desktop has the
          links in the index and the toggle in the header). Say hello keeps only the toggle: it lists the
          profiles already. */}
      <div ref={profilesRef} className="absolute right-5 top-[60px] z-20 flex gap-1 sm:hidden">
        {!hello &&
          profiles.map((x, i) => (
            <a
              key={x.label}
              href={x.href}
              {...external}
              aria-label={x.label}
              title={x.label}
              style={d(0.5 + i * 0.04)}
              className={`intro ${bareIcon}`}
            >
              <InkIcon label={x.label} />
            </a>
          ))}
        {/* On Say hello its intro text (up to 288px wide, top left) would reach under the toggle on narrow phones. */}
        <SoundToggle on={sound} style={d(0.58)} className={`intro ${bareIcon} ${hello ? "max-[369px]:hidden" : ""}`} />
      </div>

      {hello ? (
        <>
          <p className="scene-in absolute left-5 top-[72px] z-10 max-w-[18rem] text-[13px] leading-[1.5] sm:bottom-7 sm:left-7 sm:top-auto">
            <b className="font-medium">Say hello.</b> Find me on GitHub, LinkedIn or X, or read my
            resume.
          </p>
          <ul className="scene-in absolute right-5 top-[116px] z-10 grid w-[calc(100vw-40px)] grid-cols-2 gap-2 sm:bottom-7 sm:right-7 sm:top-auto sm:block sm:w-[250px] sm:space-y-2">
            {[
              ...hero.socials.map((s) => ({
                name: s.label,
                sub: handle(s.href),
                href: s.href,
                icon: `/icons/${s.label.toLowerCase()}.svg` as string | undefined,
              })),
              { name: "Resume", sub: "PDF on Google Drive", href: hero.resumeLink, icon: undefined },
            ].map((c) => (
              <li key={c.name}>
                <a
                  href={c.href}
                  {...external}
                  className="glass flex items-center gap-3 rounded-[16px] p-2.5 transition-colors hover:bg-current/10"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-[11px] bg-current/10 text-[14px] font-medium">
                    {c.icon ? (
                      <Image src={c.icon} alt="" width={40} height={40} unoptimized className="size-[22px]" />
                    ) : (
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
                        <path d="M14 3v5h5M9 13h6M9 17h6" />
                      </svg>
                    )}
                  </span>
                  <span className="min-w-0 text-[13px] leading-snug">
                    <span className="block font-medium">{c.name}</span>
                    <span className="block truncate text-[12px] opacity-80">{c.sub} ↗</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <p ref={textRef as React.RefObject<HTMLParagraphElement>} className="intro absolute bottom-6 left-1/2 hidden -translate-x-1/2 text-center text-[12px] leading-snug sm:block" style={d(0.6)}>
            <span className="mx-auto mb-1.5 block w-fit">
              <Avatar size={28} />
            </span>
            <span className="block font-medium">{hero.name}</span>
            <span className="block opacity-70">© {new Date().getFullYear()}</span>
          </p>
        </>
      ) : (
        <>
          <div className="index-scrim" aria-hidden="true" />
          <div className="text-scrim" aria-hidden="true" />
          <section
            ref={textRef}
            aria-label={scene.label}
            aria-live="polite"
            className="absolute inset-x-5 bottom-[88px] z-10 sm:inset-x-auto sm:bottom-7 sm:right-7 sm:w-[320px]"
          >
            <div key={scene.id} className="scene-in">
              <Copy scene={scene} />
            </div>
          </section>

          {previewLink && !preview && (
            <div className="pointer-events-none absolute inset-x-5 top-[104px] z-10 flex justify-center sm:inset-y-[76px] sm:bottom-7 sm:left-[356px] sm:right-[372px] sm:items-center">
              <button
                ref={previewRef}
                key={scene.id}
                type="button"
                onClick={() => {
                  play("open");
                  setPreview(true);
                }}
                className="card-in glass pointer-events-auto flex h-9 w-full max-w-[360px] items-center justify-center gap-2 rounded-full px-4 text-[12px] transition-colors hover:bg-current/10"
              >
                <Glyph scene={scene} size={16} />
                Click here to preview
              </button>
            </div>
          )}

          <nav
            ref={navRef}
            aria-label="Index"
            className="no-scrollbar absolute bottom-7 left-7 z-20 hidden max-h-[calc(100vh-120px)] w-[300px] overflow-y-auto sm:block"
          >
            <ol className="text-[13px]">
              {scenes
                .map((s, i) => {
                  const active = s.id === id;
                  const newGroup = s.group && scenes[i - 1]?.group !== s.group;
                  return (
                    <Fragment key={s.id}>
                      {newGroup && (
                        <li aria-hidden="true" className="mb-1 mt-3 text-[11px] opacity-80">
                          {s.group}
                        </li>
                      )}
                      <li className="intro flex items-center gap-1" style={d(0.47 + i * 0.03)}>
                        <button
                          type="button"
                          onClick={() => select(s.id)}
                          aria-current={active ? "true" : undefined}
                          className={`flex h-[26px] min-w-0 flex-1 items-center gap-2.5 text-left transition-opacity duration-200 ${
                            active ? "opacity-100" : "opacity-70 hover:opacity-95"
                          }`}
                        >
                          <span
                            className={`size-[4px] shrink-0 rounded-full bg-current transition-transform duration-300 ${
                              active ? "scale-100" : "scale-0"
                            }`}
                          />
                          <Glyph scene={s} />
                          <span className="flex-1 tracking-[-0.01em]">{s.label}</span>
                          <span className="text-[11px] opacity-80">{s.note}</span>
                        </button>
                        {s.kind === "hello" &&
                          profiles.map((x) => (
                            <a
                              key={x.label}
                              href={x.href}
                              {...external}
                              aria-label={x.label}
                              title={x.label}
                              className="flex size-[26px] shrink-0 items-center justify-center rounded-full opacity-75 transition hover:bg-current/10 hover:opacity-100"
                            >
                              <InkIcon label={x.label} />
                            </a>
                          ))}
                      </li>
                    </Fragment>
                  );
                })}
            </ol>
          </nav>

          {id === "home" && (
            <p className="intro absolute bottom-6 left-1/2 z-10 hidden -translate-x-1/2 text-[11px] opacity-80 sm:block" style={d(0.9)}>
              Scroll, or use ↑ ↓
            </p>
          )}
          {id === "home" && (
            <p
              className="intro absolute bottom-[58px] left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap text-[11px] opacity-80 sm:hidden"
              style={d(0.9)}
            >
              Swipe to explore
              <span className="swipe-nudge" aria-hidden="true">→</span>
            </p>
          )}
        </>
      )}

      <div
        ref={chips}
        data-swipe-ignore
        className="no-scrollbar absolute inset-x-0 bottom-4 z-20 flex gap-2 overflow-x-auto px-5 sm:hidden"
      >
        {scenes.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => select(s.id)}
            aria-current={s.id === id ? "true" : undefined}
            className={`glass flex h-9 shrink-0 items-center gap-2 rounded-full px-3 text-[13px] transition-opacity ${
              s.id === id ? "bg-current/15 opacity-100" : "opacity-75"
            }`}
          >
            <Glyph scene={s} />
            {s.label}
          </button>
        ))}
      </div>
      </div>

          {previewLink && preview && (
            <div
              className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-3 sm:p-10"
              onClick={closePreview}
              role="dialog"
              aria-modal="true"
              aria-label={`${scene.project?.title} preview`}
            >
              <div
                ref={dialogRef}
                className="card-in flex h-full w-full max-w-[1500px] flex-col overflow-hidden rounded-[16px] bg-white text-[#14171c] shadow-2xl [&_a:focus-visible]:outline-[#14171c] [&_button:focus-visible]:outline-[#14171c]"
                onClick={(e) => e.stopPropagation()}
                onKeyDown={trapTab}
              >
                <div className="flex h-10 shrink-0 items-center gap-3 border-b border-black/10 bg-[#f3f4f6] px-4 text-[12px]">
                  <Glyph scene={scene} size={16} />
                  <span className="min-w-0 flex-1 truncate font-medium">
                    {scene.project?.title}
                    <span className="ml-2 font-normal opacity-60">{new URL(previewLink).host}</span>
                  </span>
                  <a
                    href={previewLink}
                    {...external}
                    className="flex h-7 items-center gap-1 rounded-full px-3 transition-colors hover:bg-black/10"
                  >
                    Open in new tab ↗
                  </a>
                  <button
                    ref={closeRef}
                    type="button"
                    onClick={closePreview}
                    aria-label="Close preview"
                    className="flex size-7 items-center justify-center rounded-full transition-colors hover:bg-black/10"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                      <path d="M6 6l12 12M18 6 6 18" />
                    </svg>
                  </button>
                </div>
                {/* The site's own scrollbar can't be styled from here, so the frame is made a scrollbar
                    wider than its window and the scrollbar is cropped off. Wheel, touch and keys still scroll. */}
                <div className="relative min-h-0 flex-1 overflow-hidden bg-white">
                  <iframe
                    src={previewLink}
                    title={`${scene.project?.title} preview`}
                    sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                    className="absolute left-0 top-0 block h-full border-0"
                    style={{ width: `calc(100% + ${barWidth}px)` }}
                  />
                </div>
                <span
                  tabIndex={0}
                  aria-hidden="true"
                  className="sr-only"
                  onFocus={() => dialogRef.current?.querySelector<HTMLElement>("a[href],button")?.focus()}
                />
              </div>
            </div>
          )}
    </div>
  );
}
