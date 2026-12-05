export interface Project {
  id: string;
  title: string;
  description: string;
  longDescription: string;
  tags: string[];
  image?: string;
  link?: string;
}

export interface Role {
  period: string;
  role: string;
  company: string;
  summary: string;
}

export interface SkillGroup {
  category: string;
  items: string[];
}

export const hero = {
  name: "Aman Adhikari",
  role: "Full Stack Engineer",
  location: "Bengaluru, India",
  resumeLink:
    "https://drive.google.com/file/d/1w_O0wZNQdFeoiy1AHgOerab_VnNFTaXR/view?usp=sharing",
  socials: [
    { label: "Github", href: "https://github.com/Doritosaur" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/amanadhikari31" },
    { label: "X", href: "https://x.com/amanneox" },
  ],
};

export const roles: Role[] = [
  {
    period: "Feb 2026 – Now",
    role: "Full Stack Engineer",
    company: "SuperLaw",
    summary:
      "At SuperLaw I work across the stack, from the chat and document-review interfaces lawyers use, with AI-assisted case research, to the backend services behind file conversion, translation and AI document processing.",
  },
  {
    period: "Oct 2022 – Dec 2024",
    role: "Co-Founder / Full Stack Engineer",
    company: "Cryptk",
    summary:
      "Co-founded a crypto trading product and owned most of its engineering. That included a custom charting library that renders over 100K candles in under 100ms, and a live price feed that keeps up with more than 500 updates a second.",
  },
  {
    period: "Mar 2022 – Sep 2022",
    role: "Software Engineer / Frontend Engineer",
    company: "Ascendeum",
    summary:
      "Worked on the frontend for ad analytics, creating an interactive charting library and the ad tracking and budget tools that more than 50 client accounts relied on.",
  },
  {
    period: "Aug 2020 – Mar 2022",
    role: "System Engineer Specialist",
    company: "Infosys",
    summary:
      "Delivered a supply chain platform for METRO, backed by a library of over 100 components that three teams shared. Also tuned the DHL shipment system, which handles more than 10K operations a day, and cut its database query times in half.",
  },
];

export const skills: SkillGroup[] = [
  {
    category: "Languages",
    items: ["JavaScript (ES6+)", "TypeScript", "Python", "Java", "SQL"],
  },
  {
    category: "Frontend",
    items: ["Next.js", "React", "Redux", "D3.js", "Tailwind CSS", "Shadcn", "HTML5/CSS3"],
  },
  {
    category: "Backend",
    items: ["Node.js", "Nest.js", "Spring Boot", "PostgreSQL"],
  },
  {
    category: "Tools & DevOps",
    items: ["Git", "Docker", "AWS", "gRPC", "WebSockets", "Mapbox", "Zod", "Immer", "Zustand"],
  },
];

// Every skill as one list, core stack first. Used where skills show as a single row (the phone chips).
const PRIORITY = ["JavaScript (ES6+)", "TypeScript", "Next.js", "React"];
const allSkills = skills.flatMap((g) => g.items);
export const skillsByPriority: string[] = [
  ...new Set([...PRIORITY.filter((s) => allSkills.includes(s)), ...allSkills]),
];

export const projects: Project[] = [
  {
    id: "cairn",
    title: "Cairn",
    description: "A local-first desktop workspace for your projects",
    longDescription:
      "A desktop workspace where the tasks, notes and decisions for each project live in one file on your machine. Its assistant only suggests; nothing changes until you accept.",
    tags: ["Tauri", "Rust", "Ollama"],
    link: "https://cairn-landing.vercel.app/",
  },
  {
    id: "xplot",
    title: "Xplot",
    description: "Fast, small canvas charts for large datasets",
    longDescription:
      "Fast, small canvas charts that stay smooth with hundreds of thousands of points. An MCP server lets AI assistants render them as PNGs, no browser needed.",
    tags: ["Charting", "Typed Arrays", "Decimation"],
    link: "https://xplot-wf8j-iota.vercel.app/",
  },
  {
    id: "meridian",
    title: "Meridian",
    description: "Real-time prediction market monitor on a world map",
    longDescription:
      "A live map of Polymarket activity. It surfaces whale trades, volume spikes and regional surges as they happen, and can send alerts to Discord.",
    tags: ["deck.gl", "WebSockets", "Redis"],
    link: "https://meridian-silk-nu.vercel.app/",
  },
  {
    id: "redline",
    title: "Redline",
    description: "Frontend performance audits that tell you what to fix",
    longDescription:
      "Frontend performance audits that tell you what to change: fixes ranked by impact, each traced to the source file or npm package behind it. It proves the change worked and fails CI on regressions.",
    tags: ["CLI", "CI", "Performance"],
    link: "https://redline-landing-sand.vercel.app/",
  },
  {
    id: "lumina",
    title: "Lumina",
    description: "Landing page for an AI documentation platform",
    longDescription:
      "A marketing site for Lumina, an AI-powered documentation platform that keeps docs in sync with your codebase. Built with React, TypeScript and Tailwind, animated with Framer Motion and Lottie.",
    tags: ["React", "Framer Motion", "Lottie"],
    link: "https://landing-001-smoky.vercel.app/",
  },
];
