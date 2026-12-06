import { projects, roles, type Project, type Role } from "./content";

import type { SkyKey } from "./skies";

export type SceneKind = "home" | "project" | "role" | "hello";

export interface Scene {
  id: string;
  group: "Projects" | "Work" | "Aman" | null;
  label: string;
  note: string;
  kind: SceneKind;
  sky: SkyKey;
  seed: number;
  /** Real app / company mark, when one is available. Others fall back to a letter tile. */
  icon?: string;
  iconBg?: string;
  project?: Project;
  role?: Role;
}

// Which halftone sky each scene sits under. Change a value to re-skin a scene.
const projectSkies: Record<string, SkyKey> = {
  cairn: "dawn",
  xplot: "mono",
  meridian: "aurora",
  redline: "ember",
  lumina: "sun",
};
const roleSkies: Record<string, SkyKey> = {
  superlaw: "cyan",
  cryptk: "night",
  ascendeum: "forest",
  infosys: "storm",
};

// Marks fetched from each product's or company's own site, redrawn heavier where they thinned out at icon size
// (Cryptk) and set on a coloured tile where they were pale on white (Cryptk, Infosys). To add another, drop
// public/icons/<name>.png in and add it here.
const roleIcons: Record<string, string> = {
  superlaw: "/icons/superlaw.png",
  ascendeum: "/icons/ascendeum.png",
  cryptk: "/icons/cryptk.svg",
  infosys: "/icons/infosys.svg",
};
// Tile colour behind marks that are transparent. Cryptk's mark is light on its own dark ink and Infosys's
// white on its brand blue, so no mark sits on a white square.
const iconBg: Record<string, string> = { meridian: "#0a0f14", cryptk: "#090a0b", infosys: "#3781c2" };

const projectNotes: Record<string, string> = {
  cairn: "Workspace",
  xplot: "Charts",
  meridian: "Markets",
  redline: "Performance",
  lumina: "Docs",
};

// "Oct 2022 – Dec 2024" -> "2022–24", "Mar 2022 – Sep 2022" -> "2022", "Feb 2026 – Now" -> "2026–now"
function years(period: string): string {
  const [from, to = ""] = period.split("–").map((s) => s.trim());
  const a = from.match(/\d{4}/)?.[0] ?? "";
  const b = to.match(/\d{4}/)?.[0];
  if (!b) return `${a}–now`;
  return a === b ? a : `${a}–${b.slice(2)}`;
}

export function buildScenes(): Scene[] {
  return [
    {
      id: "home",
      group: null,
      label: "Aman Adhikari",
      note: "",
      kind: "home",
      sky: "azure",
      seed: 1,
    },
    ...projects.map<Scene>((p, i) => ({
      id: p.id,
      group: "Projects",
      label: p.title,
      note: projectNotes[p.id] ?? "Project",
      kind: "project",
      sky: projectSkies[p.id] ?? "cyan",
      seed: 10 + i,
      icon: `/icons/${p.id}.svg`,
      iconBg: iconBg[p.id],
      project: p,
    })),
    ...roles.map<Scene>((r, i) => {
      const id = r.company.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      return {
      id,
      group: "Work",
      label: r.company,
      note: years(r.period),
      kind: "role",
      sky: roleSkies[id] ?? "cyan",
      seed: 30 + i,
      icon: roleIcons[id],
      iconBg: iconBg[id],
      role: r,
    };
    }),
{
      id: "hello",
      group: "Aman",
      label: "Say hello",
      note: "",
      kind: "hello",
      icon: "/icons/hello.jpg",
      sky: "dusk",
      seed: 3,
    },
  ];
}
