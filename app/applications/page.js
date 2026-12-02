import Link from "next/link";
import { getApplications, STAGES } from "@/lib/data";
import AutoSubmitForm from "@/app/components/AutoSubmitForm";

const SORTS = [
  ["newest", "Newest first"],
  ["oldest", "Oldest first"],
  ["company-asc", "Company A–Z"],
  ["company-desc", "Company Z–A"],
  ["role-asc", "Role A–Z"],
  ["stage-asc", "Stage A–Z"],
];

// Applications list (Section B). Search, filtering and sorting happen on the
// server using query-string values, so the page works without client JavaScript.
export default async function Applications({ searchParams }) {
  const params = await searchParams;
  const query = String(params?.q ?? "").trim().slice(0, 120);
  const stage = STAGES.includes(params?.stage) ? params.stage : "";
  const sort = SORTS.some(([value]) => value === params?.sort)
    ? params.sort
    : "newest";

  const allApplications = await getApplications();
  const normalizedQuery = query.toLocaleLowerCase();
  const applications = allApplications
    .filter((application) => {
      const matchesSearch =
        !normalizedQuery ||
        `${application.company} ${application.role}`
          .toLocaleLowerCase()
          .includes(normalizedQuery);
      const matchesStage = !stage || application.stage === stage;
      return matchesSearch && matchesStage;
    })
    .sort((a, b) => {
      switch (sort) {
        case "oldest":
          return a.created_at.localeCompare(b.created_at) || a.id - b.id;
        case "company-asc":
          return a.company.localeCompare(b.company) || a.id - b.id;
        case "company-desc":
          return b.company.localeCompare(a.company) || a.id - b.id;
        case "role-asc":
          return a.role.localeCompare(b.role) || a.id - b.id;
        case "stage-asc":
          return a.stage.localeCompare(b.stage) || a.company.localeCompare(b.company);
        case "newest":
        default:
          return b.created_at.localeCompare(a.created_at) || b.id - a.id;
      }
    });

  return (
    <div className="page-stack applications-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Career workspace</p>
          <h1>Applications</h1>
          <p className="page-description">
            Keep track of opportunities, next steps, and where each application stands.
          </p>
        </div>
        <Link className="button-link" href="/applications/new">
          <span aria-hidden="true">＋</span> Add application
        </Link>
      </div>

      {/* Submits on every change, so the list updates as you type or pick a filter. */}
      <AutoSubmitForm className="filter-panel" action="/applications">
        <div className="filter-field search-field">
          <label htmlFor="q">Search company or role</label>
          <input
            id="q"
            name="q"
            type="search"
            maxLength={120}
            placeholder="e.g. Software Engineer"
            defaultValue={query}
          />
        </div>
        <div className="filter-field">
          <label htmlFor="stage">Application stage</label>
          {/* defaultValue only applies when a select is first created, and Next.js
              can reuse this page on a later visit. The key makes React create the
              select again whenever the URL's value changes, so it always matches. */}
          <select key={stage} id="stage" name="stage" defaultValue={stage}>
            <option value="">All stages</option>
            {STAGES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-field">
          <label htmlFor="sort">Sort by</label>
          <select key={sort} id="sort" name="sort" defaultValue={sort}>
            {SORTS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-actions">
          <button type="submit">Apply filters</button>
          <Link className="subtle-link" href="/applications">Clear</Link>
        </div>
      </AutoSubmitForm>

      <div className="list-toolbar">
        <p className="result-count">
          <strong>{applications.length}</strong> of {allApplications.length} applications
        </p>
      </div>

      {applications.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon" aria-hidden="true">⌕</div>
          <h2>No applications found</h2>
          <p>Try changing your search or filters, or add a new application.</p>
          <Link className="button-secondary" href="/applications/new">Add an application</Link>
        </div>
      ) : (
        <div className="table-card">
          <table className="applications-table">
            <thead>
              <tr>
                <th>Company</th>
                <th>Role</th>
                <th>Stage</th>
                <th>Date added</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((application) => (
                <tr key={application.id}>
                  <td className="company-cell">
                    <Link href={`/applications/${application.id}`}>
                      {application.company}
                    </Link>
                  </td>
                  <td>{application.role}</td>
                  <td>
                    <span className={`stage-pill stage-${application.stage.toLowerCase()}`}>
                      {application.stage}
                    </span>
                  </td>
                  <td className="date-cell">{application.created_at}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
