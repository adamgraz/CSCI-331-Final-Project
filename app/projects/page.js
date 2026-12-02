import Link from "next/link";
import { getProjects } from "@/lib/data";
import GithubImport from "@/app/components/GithubImport";
import ProjectLink from "@/app/components/ProjectLink";

// Projects page. Lists your projects with their skills and links. Projects come from
// the GitHub import (Section A) or are added by hand, and each one opens its own page
// to edit, change skills or delete.
export default async function Projects() {
  const projects = await getProjects();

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

      {projects.length === 0 ? (
        <p className="muted-copy">No projects yet. Import from GitHub or add one by hand.</p>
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
