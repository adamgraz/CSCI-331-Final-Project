import Link from "next/link";
import ProjectForm from "@/app/components/ProjectForm";
import { getSkills } from "@/lib/data";
import { createProjectAction } from "../actions";

// Add a project by hand, for work that isn't a public GitHub repo.
export default async function NewProject({ searchParams }) {
  const params = await searchParams;
  const skills = await getSkills();

  return (
    <div className="page-stack">
      <div className="page-heading page-heading-compact">
        <div>
          <h1>Add a project</h1>
          <p className="page-description">
            For work that isn&apos;t a public GitHub repo, like class or group projects.
          </p>
        </div>
      </div>
      {params?.error && (
        <p className="form-error" role="alert">
          {params.error}
        </p>
      )}
      <div className="form-card">
        <ProjectForm action={createProjectAction} skills={skills} submitLabel="Save project" />
      </div>
      <p className="form-cancel">
        <Link href="/projects">← Back to projects</Link>
      </p>
    </div>
  );
}
