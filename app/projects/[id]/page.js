import Link from "next/link";
import { notFound } from "next/navigation";
import ProjectForm from "@/app/components/ProjectForm";
import ProjectLink from "@/app/components/ProjectLink";
import { getProject, getSkills } from "@/lib/data";
import { linkProject, unlinkProject } from "@/app/skills/actions";
import { deleteProjectAction, updateProjectAction } from "../actions";

// One project: edit its details, add or remove the skills it shows, or delete it.
// Adding a skill marks it as one you have. Removing one leaves that alone, because
// "have" is your own choice and you can change it on the skill's page.
export default async function ProjectDetail({ params, searchParams }) {
  const { id } = await params;
  const query = await searchParams;
  const project = await getProject(Number(id));
  if (!project) notFound();

  const linked = new Set(project.skills.map((s) => s.id));
  const otherSkills = (await getSkills()).filter((s) => !linked.has(s.id));
  // Skills deleting this project could mark as not had. See deleteProject in lib/data.js.
  const clearable = project.skills.filter((s) => s.have && s.only_proof && !s.have_set_by_user);

  return (
    <div className="page-stack">
      <p className="breadcrumb">
        <Link href="/projects">Projects</Link>
        <span aria-hidden="true">/</span> {project.name}
      </p>
      <div className="page-heading page-heading-compact">
        <div>
          <h1>{project.name}</h1>
          <p className="page-description">
            {project.source === "github" ? "Imported from GitHub" : "Added by hand"}
            {project.updated_at && `, updated ${project.updated_at}`}.{" "}
            <ProjectLink url={project.repo_url} />
          </p>
        </div>
      </div>
      {query?.error && (
        <p className="form-error" role="alert">
          {query.error}
        </p>
      )}

      <section className="detail-card">
        <h2>Details</h2>
        <ProjectForm action={updateProjectAction} project={project} submitLabel="Save changes" />
      </section>

      <section className="detail-card">
        <h2>Skills it shows</h2>
        {project.skills.length === 0 ? (
          <p className="muted-copy">No skills linked yet.</p>
        ) : (
          <ul>
            {project.skills.map((s) => (
              <li key={s.id}>
                <Link href={`/skills/${s.id}`}>{s.name}</Link>{" "}
                <form action={unlinkProject} style={{ display: "inline" }}>
                  <input type="hidden" name="projectId" value={project.id} />
                  <input type="hidden" name="skillId" value={s.id} />
                  <button type="submit" className="button-secondary">
                    Remove
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
        {otherSkills.length > 0 && (
          <form action={linkProject}>
            <input type="hidden" name="projectId" value={project.id} />
            <label htmlFor="skillId">Add a skill </label>
            <select id="skillId" name="skillId" required>
              {otherSkills.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>{" "}
            <button type="submit">Add</button>
          </form>
        )}
      </section>

      <details className="delete-panel">
        <summary>Delete this project</summary>
        <p>This permanently deletes the project and its skill links.</p>
        <form action={deleteProjectAction}>
          <input type="hidden" name="projectId" value={project.id} />
          {clearable.length > 0 && (
            <p>
              <label>
                <input type="checkbox" name="clearSkills" /> Also mark these as skills I
                don&apos;t have: {clearable.map((s) => s.name).join(", ")}
              </label>
              <br />
              <small>
                Only skills no other project proves, and that you didn&apos;t set by hand.
              </small>
            </p>
          )}
          <button className="button-danger" type="submit">
            Confirm deletion
          </button>
        </form>
      </details>
    </div>
  );
}
