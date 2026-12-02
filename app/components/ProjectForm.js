// Form for adding a project by hand or editing one. A Server Component, so it works
// without client JavaScript. Pass skills to show a checkbox per skill (when adding).
// When editing, skills are added and removed on the project page instead.
export default function ProjectForm({ action, project, skills, submitLabel }) {
  return (
    <form action={action} className="application-form">
      {project && <input type="hidden" name="projectId" value={project.id} />}

      <div className="form-grid">
        <div className="form-field form-field-wide">
          <label htmlFor="name">
            Name <span className="required-mark">*</span>
          </label>
          <input id="name" name="name" required maxLength={100} defaultValue={project?.name ?? ""} />
        </div>

        <div className="form-field form-field-wide">
          <label htmlFor="repoUrl">Link</label>
          <input
            id="repoUrl"
            name="repoUrl"
            type="url"
            pattern="https?://.+"
            maxLength={500}
            placeholder="https://github.com/you/project"
            defaultValue={project?.repo_url ?? ""}
          />
          <small className="field-help">A GitHub repo, a live demo, or anywhere else it lives.</small>
        </div>

        <div className="form-field form-field-wide">
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            name="description"
            rows={4}
            maxLength={1000}
            defaultValue={project?.description ?? ""}
          />
        </div>

        {skills && (
          <fieldset className="form-field form-field-wide skill-checkboxes">
            <legend>Skills it shows</legend>
            {skills.map((s) => (
              <label key={s.id}>
                <input type="checkbox" name="skillId" value={s.id} /> {s.name}
              </label>
            ))}
            <small className="field-help">Checked skills are also marked as ones you have.</small>
          </fieldset>
        )}
      </div>

      <div className="form-actions">
        <button type="submit">{submitLabel}</button>
      </div>
    </form>
  );
}
