import Link from "next/link";
import { getProjects } from "@/lib/data";
import AutoSubmitForm from "@/app/components/AutoSubmitForm";
import GithubImport from "@/app/components/GithubImport";
import ProjectLink from "@/app/components/ProjectLink";

const SOURCES = [
  ["github", "GitHub import"],
  ["manual", "Added by hand"],
];

// Projects page. Lists your projects with their skills and links. Projects come from
// the GitHub import (Section A) or are added by hand, and each one opens its own page
// to edit, change skills or delete.
// Search and filters live in the URL, like /projects?q=store&skill=2&source=github,
// and the filtering happens on the server, the same way as Applications and Skills.
export default async function Projects({ searchParams }) {
  const params = await searchParams;
  const query = String(params?.q ?? "").trim().slice(0, 100).toLowerCase();
  const source = SOURCES.some(([value]) => value === params?.source) ? params.source : "";

  const allProjects = await getProjects();
  // The skill dropdown only lists skills that at least one project shows.
  const skillOptions = [
    ...new Map(allProjects.flatMap((p) => p.skills).map((s) => [String(s.id), s.name])),
  ].sort((a, b) => a[1].localeCompare(b[1]));
  const skill = skillOptions.some(([id]) => id === params?.skill) ? params.skill : "";

  const projects = allProjects.filter(
    (p) =>
      (!query || `${p.name} ${p.description}`.toLowerCase().includes(query)) &&
      (!skill || p.skills.some((s) => String(s.id) === skill)) &&
      (!source || p.source === source)
  );

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <h1>Projects</h1>
        </div>
        <Link className="button-link" href="/projects/new">
          <span aria-hidden="true">＋</span> Add project
        </Link>
      </div>

      <GithubImport />

      {/* Submits on every change, so the list updates as you type or pick a filter. */}
      <AutoSubmitForm className="filter-panel" action="/projects">
        <div className="filter-field search-field">
          <label htmlFor="q">Search name or description</label>
          <input
            id="q"
            name="q"
            type="search"
            maxLength={100}
            placeholder="e.g. store"
            defaultValue={params?.q ?? ""}
          />
        </div>
        <FilterSelect id="skill" label="Skill" value={skill} options={skillOptions} />
        <FilterSelect id="source" label="Source" value={source} options={SOURCES} />
        <div className="filter-actions">
          <button type="submit">Apply filters</button>
          <Link className="subtle-link" href="/projects">
            Clear
          </Link>
        </div>
      </AutoSubmitForm>

      <p className="result-count">
        <strong>{projects.length}</strong> of {allProjects.length} projects
      </p>

      {projects.length === 0 ? (
        <p className="muted-copy">
          {allProjects.length === 0
            ? "No projects yet. Import from GitHub or add one by hand."
            : "No projects match these filters."}
        </p>
      ) : (
        <div className="table-card">
          <table>
            <thead>
              <tr>
                <th>Project</th>
                <th>Skills</th>
                <th>Source</th>
                <th>Updated</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => (
                <tr key={p.id}>
                  <td className="company-cell">
                    <Link href={`/projects/${p.id}`}>{p.name}</Link>
                    {p.description && <div className="muted-copy">{p.description}</div>}
                  </td>
                  <td>{p.skills.map((s) => s.name).join(", ") || "None"}</td>
                  <td>
                    {p.source === "github" ? "GitHub import" : "Added by hand"}
                    {p.repo_url && (
                      <>
                        <br />
                        <ProjectLink url={p.repo_url} />
                      </>
                    )}
                  </td>
                  <td className="date-cell">{p.updated_at ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// One dropdown in the filter form. The empty option means no filter. The key makes
// React create the select again when the URL's value changes, because defaultValue
// only applies once and Next.js can reuse this page on a later visit.
function FilterSelect({ id, label, value, options }) {
  return (
    <div className="filter-field">
      <label htmlFor={id}>{label}</label>
      <select key={value} id={id} name={id} defaultValue={value}>
        <option value="">All</option>
        {options.map(([option, text]) => (
          <option key={option} value={option}>
            {text}
          </option>
        ))}
      </select>
    </div>
  );
}
