// Shared form for creating and editing an application (Section B).
// This is a Server Component; its action is a Server Action supplied by the page.
export default function ApplicationForm({ action, application, submitLabel }) {
  return (
    <form action={action} className="application-form">
      {application && (
        <input type="hidden" name="applicationId" value={application.id} />
      )}

      <div className="form-grid">
        <div className="form-field">
          <label htmlFor="company">
            Company <span className="required-mark">*</span>
          </label>
          <input
            id="company"
            name="company"
            type="text"
            required
            maxLength={100}
            defaultValue={application?.company ?? ""}
          />
        </div>

        <div className="form-field">
          <label htmlFor="role">
            Job title / role <span className="required-mark">*</span>
          </label>
          <input
            id="role"
            name="role"
            type="text"
            required
            maxLength={150}
            defaultValue={application?.role ?? ""}
          />
        </div>

        <div className="form-field form-field-wide">
          <label htmlFor="postingUrl">Job posting URL</label>
          <input
            id="postingUrl"
            name="postingUrl"
            type="url"
            pattern="https?://.+"
            maxLength={500}
            placeholder="https://example.com/jobs/123"
            defaultValue={application?.posting_url ?? ""}
          />
        </div>

        <div className="form-field form-field-wide">
          <label htmlFor="postingText">Job posting text</label>
          <textarea
            id="postingText"
            name="postingText"
            rows={10}
            maxLength={30000}
            defaultValue={application?.posting_text ?? ""}
          />
          <small className="field-help">
            Paste the job description so the skills matcher can identify skills the
            posting mentions. This field can be left blank.
          </small>
        </div>

        <div className="form-field form-field-wide">
          <label htmlFor="notes">Notes</label>
          <textarea
            id="notes"
            name="notes"
            rows={5}
            maxLength={5000}
            defaultValue={application?.notes ?? ""}
          />
        </div>
      </div>

      <div className="form-actions">
        <button type="submit">{submitLabel}</button>
      </div>
    </form>
  );
}
