import Scene from "./components/Scene";
import { hero, projects, roles, skills } from "./content";

// The visible page is an interactive scene. This visually hidden plain-text copy is for search
// engines, reader modes, anything that doesn't run scripts, and screen readers: it carries the
// page's h1 and every project and role, where the scene only shows one at a time.
export default function Home() {
  return (
    <main>
      <div className="sr-only">
        <h1>
          {hero.name}, {hero.role.toLowerCase()} in {hero.location}
        </h1>
        <p>I love building things with computers.</p>
        <section>
          <h2>Projects</h2>
          {projects.map((p) => (
            <article key={p.id}>
              <h3>{p.title}</h3>
              <p>{p.description}</p>
              <p>{p.longDescription}</p>
              {p.link && <a href={p.link} tabIndex={-1}>Visit {p.title}</a>}
            </article>
          ))}
        </section>
        <section>
          <h2>Work</h2>
          {roles.map((r) => (
            <article key={r.company}>
              <h3>{r.company}</h3>
              <p>
                {r.role}, {r.period}
              </p>
              <p>{r.summary}</p>
            </article>
          ))}
        </section>
        <section>
          <h2>Skills</h2>
          {skills.map((g) => (
            <p key={g.category}>
              {g.category}: {g.items.join(", ")}
            </p>
          ))}
        </section>
      </div>
      <Scene />
    </main>
  );
}
