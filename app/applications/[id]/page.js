import Link from "next/link";
import { notFound } from "next/navigation";
import { getApplication, STAGES } from "@/lib/data";
import SkillsGap from "@/app/components/SkillsGap";
import {
  changeApplicationStageAction,
  deleteApplicationAction,
} from "../actions";

// Job detail page (Section B). The skills-gap section and its application prop
// remain owned by Section A; this page keeps the existing integration unchanged.
export default async function ApplicationDetail({ params, searchParams }) {
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id < 1) notFound();

  const application = await getApplication(id);
  if (!application) notFound();
  const query = await searchParams;

  return (
    <div className="page-stack application-detail">
      <p className="breadcrumb"><Link href="/applications">Applications</Link><span aria-hidden="true">/</span> Application details</p>

      <div className="detail-heading">
        <div>
          <p className="eyebrow">Job application</p>
          <h1>{application.role}</h1>
          <p className="detail-company">{application.company}</p>
        </div>
        <div className="detail-heading-actions">
          <span className={`stage-pill stage-${application.stage.toLowerCase()}`}>
            {application.stage}
          </span>
          <Link className="button-secondary" href={`/applications/${id}/edit`}>Edit application</Link>
        </div>
      </div>

      {query?.error && <p className="form-error" role="alert">{query.error}</p>}

      <div className="detail-grid">
        <section className="detail-card opportunity-card">
          <p className="eyebrow">Overview</p>
          <h2>Opportunity details</h2>
          <dl className="detail-list">
            <div>
              <dt>Company</dt>
              <dd>{application.company}</dd>
            </div>
            <div>
              <dt>Position</dt>
              <dd>{application.role}</dd>
            </div>
            <div>
              <dt>Date added</dt>
              <dd>{application.created_at}</dd>
            </div>
            {application.posting_url && (
              <div>
                <dt>Job posting</dt>
                <dd><a href={application.posting_url} target="_blank" rel="noreferrer">Open job posting ↗</a></dd>
              </div>
            )}
          </dl>
        </section>

        <section className="detail-card stage-card">
          <p className="eyebrow">Keep moving</p>
          <h2>Update application stage</h2>
          <p className="muted-copy">Record your latest progress. Each change is added to the history below.</p>
          <form className="stage-update-form" action={changeApplicationStageAction}>
            <input type="hidden" name="applicationId" value={application.id} />
            <label htmlFor="stage">New stage</label>
            <select id="stage" name="stage" defaultValue={application.stage}>
              {STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {stage}
                </option>
              ))}
            </select>
            <button type="submit">Update stage</button>
          </form>
        </section>
      </div>

      {application.notes && (
        <section className="detail-card notes-card">
          <p className="eyebrow">Personal notes</p>
          <h2>Notes</h2>
          <p className="preserve-lines">{application.notes}</p>
        </section>
      )}

      {application.posting_text && (
        <details className="detail-card posting-details">
          <summary>View original job posting text</summary>
          <pre>{application.posting_text}</pre>
        </details>
      )}

      <section className="detail-card history-card">
        <p className="eyebrow">Your progress</p>
        <h2>Stage history</h2>
        {application.stageChanges.length === 0 ? (
          <p className="muted-copy">No stage history is available.</p>
        ) : (
          <ol className="stage-history-list">
            {application.stageChanges.map((change, index) => (
              <li key={`${change.stage}-${change.changed_at}-${index}`}>
                <span className="history-marker" aria-hidden="true" />
                <div>
                  <strong>{change.stage}</strong>
                  <span>{change.changed_at}</span>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      <div className="skills-gap-wrapper">
        <SkillsGap application={application} />
      </div>

      <details className="delete-panel">
        <summary>Delete this application</summary>
        <p>This permanently deletes the application, its stage history, and its job-skill links.</p>
        <form action={deleteApplicationAction}>
          <input type="hidden" name="applicationId" value={application.id} />
          <button className="button-danger" type="submit">Confirm deletion</button>
        </form>
      </details>
    </div>
  );
}
