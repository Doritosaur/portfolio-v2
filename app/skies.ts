// Eleven halftone skies. Colours are the palettes printed on each sky card:
// bg is the paper (or night), ramp runs from the faintest dots to the heaviest ones.
export type SkyKey = "sun" | "azure" | "dawn" | "dusk" | "storm" | "aurora" | "ember" | "cyan" | "night" | "forest" | "mono";

export interface SkySpec {
  /** Paper colour behind the dots. */
  bg: string;
  /** Dot colour from light coverage to heavy coverage. */
  ramp: [string, string, string, string];
  /** Text colour on this sky. */
  fg: string;
  /** Colour of the drifting cloud dots and the plane. */
  cloud: string;
  /** 0..1, how many stars show. */
  stars: number;
  /** Angle of the dot screen, in radians. */
  angle: number;
  /** Whether the paper is light (UI uses dark ink) or dark. */
  light: boolean;
}

export const SKIES: Record<SkyKey, SkySpec> = {
  sun: {
    bg: "#FFF4E0",
    ramp: ["#FFE9C4", "#FFD23F", "#EF6F26", "#A32D0C"],
    fg: "#2B1206",
    cloud: "#A32D0C",
    stars: 0,
    angle: 0.5,
    light: true,
  },
  azure: {
    bg: "#FCF6E6",
    ramp: ["#D6ECFB", "#5CBBF2", "#1688E6", "#0848B0"],
    fg: "#06285A",
    cloud: "#0848B0",
    stars: 0,
    angle: 0.5,
    light: true,
  },
  dawn: {
    bg: "#FFF1EC",
    ramp: ["#FFD9D2", "#F28FA6", "#8E4FB0", "#3A2370"],
    fg: "#2A1540",
    cloud: "#5A2E86",
    stars: 0,
    angle: 0.48,
    light: true,
  },
  dusk: {
    bg: "#15121F",
    ramp: ["#1B1729", "#40376A", "#8A6B9C", "#DDB9A6"],
    fg: "#F2EDF5",
    cloud: "#DDB9A6",
    stars: 0.35,
    angle: 0.58,
    light: false,
  },
  storm: {
    bg: "#E9EDF1",
    ramp: ["#D5DBE3", "#8A96A8", "#4A5568", "#1B2230"],
    fg: "#111827",
    cloud: "#2D3748",
    stars: 0,
    angle: 0.46,
    light: true,
  },
  aurora: {
    bg: "#06110F",
    ramp: ["#0B1F1A", "#1FBF8F", "#5CF2C4", "#D8FFF1"],
    fg: "#E6FFF6",
    cloud: "#D8FFF1",
    stars: 0.6,
    angle: 0.6,
    light: false,
  },
  ember: {
    bg: "#120806",
    ramp: ["#1A0B07", "#FF5A1F", "#FF9B3D", "#FFE1B8"],
    fg: "#FFF1E0",
    cloud: "#FFE1B8",
    stars: 0,
    angle: 0.62,
    light: false,
  },
  cyan: {
    bg: "#FFFFFF",
    ramp: ["#EEF6FF", "#7CC8EE", "#00A3D9", "#0B3D91"],
    fg: "#07224D",
    cloud: "#0B3D91",
    stars: 0,
    angle: 0.45,
    light: true,
  },
  night: {
    bg: "#08090C",
    ramp: ["#0F1218", "#1F3FFF", "#47C6FF", "#D9FBFF"],
    fg: "#EAF6FF",
    cloud: "#D9FBFF",
    stars: 0.85,
    angle: 0.55,
    light: false,
  },
  forest: {
    bg: "#EEF3E4",
    ramp: ["#DFE9D0", "#B8E04B", "#2F7A44", "#16341F"],
    fg: "#10261A",
    cloud: "#16341F",
    stars: 0,
    angle: 0.52,
    light: true,
  },
  mono: {
    bg: "#F7F5F1",
    ramp: ["#ECE9E3", "#9A9A9A", "#3D3D3D", "#111111"],
    fg: "#111111",
    cloud: "#111111",
    stars: 0,
    angle: 0.5,
    light: true,
  },
};
