import Link from "next/link";
import { getSkills } from "@/lib/data";
import AutoSubmitForm from "@/app/components/AutoSubmitForm";
import { addSkill } from "./actions";

// The three "Have it" statuses. A gap is a skill you don't have that a job needs.
const STATUSES = [
  ["yes", "Yes"],
  ["gap", "No, a gap"],
  ["no", "No"],
];

// Options for the jobs and projects filters.
const COUNTS = [
  ["1", "1 or more"],
  ["0", "None"],
];

function status(skill) {
  if (skill.have) return "yes";
  return skill.job_count > 0 ? "gap" : "no";
}

// A filter value from the URL, or "" (show all) when it isn't one of the options.
function pick(value, options) {
  return options.some(([option]) => option === value) ? value : "";
}

// True when count passes a jobs or projects filter.
function countMatches(filter, count) {
  if (filter === "1") return count > 0;
  if (filter === "0") return count === 0;
  return true;
}

// Skills page (Section A). Every skill, whether you have it, how many jobs need it
// and how many projects prove it. The filters combine and live in the URL, like
// /skills?q=java&have=gap&projects=0, and the filtering happens on the server.
export default async function Skills({ searchParams }) {
  const params = await searchParams;
  const query = String(params?.q ?? "").trim().slice(0, 50).toLowerCase();
  const have = pick(params?.have, STATUSES);
  const jobs = pick(params?.jobs, COUNTS);
  const projects = pick(params?.projects, COUNTS);

  const allSkills = await getSkills();
  // The search also checks other names, so "k8s" finds Kubernetes.
  const skills = allSkills.filter(
    (s) =>
      (!query || `${s.name} ${s.aliases}`.toLowerCase().includes(query)) &&
      (!have || status(s) === have) &&
      countMatches(jobs, s.job_count) &&
      countMatches(projects, s.project_count)
  );
  const label = Object.fromEntries(STATUSES);

  return (
    <>
      <div className="page-stack">
        <h1>Skills</h1>

        <AutoSubmitForm className="filter-panel filter-panel-wide" action="/skills">
          <div className="filter-field search-field">
            <label htmlFor="q">Search skills</label>
            <input
              id="q"
              name="q"
              type="search"
              maxLength={50}
              placeholder="e.g. React or k8s"
              defaultValue={params?.q ?? ""}
            />
          </div>
          <FilterSelect id="have" label="Have it" value={have} options={STATUSES} />
          <FilterSelect id="jobs" label="Jobs that need it" value={jobs} options={COUNTS} />
          <FilterSelect id="projects" label="Projects that show it" value={projects} options={COUNTS} />
          <div className="filter-actions">
            <button type="submit">Apply filters</button>
            <Link className="subtle-link" href="/skills">
              Clear
            </Link>
          </div>
        </AutoSubmitForm>

        <p className="result-count">
          <strong>{skills.length}</strong> of {allSkills.length} skills
        </p>

        {skills.length === 0 ? (
          <p className="muted-copy">No skills match these filters.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Skill</th>
                <th>Have it</th>
                <th>Jobs that need it</th>
                <th>Projects that show it</th>
              </tr>
            </thead>
            <tbody>
              {skills.map((s) => (
                <tr key={s.id}>
                  <td>
                    <Link href={`/skills/${s.id}`}>{s.name}</Link>
                  </td>
                  <td>{label[status(s)]}</td>
                  <td>{s.job_count}</td>
                  <td>{s.project_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <h2>Add a skill</h2>
      <p>Saved job postings are checked for the new skill right away.</p>
      <form action={addSkill}>
        <label htmlFor="name">Name </label>
        <input id="name" name="name" required maxLength={50} />{" "}
        <label htmlFor="new-aliases">Other names </label>
        <input id="new-aliases" name="aliases" placeholder="k8s, kube" maxLength={200} />{" "}
        <button type="submit">Add</button>
      </form>
    </>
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
