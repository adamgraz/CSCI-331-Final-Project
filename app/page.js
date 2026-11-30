import Link from "next/link";
import { getSkillsProgress, getStageCounts } from "@/lib/data";

// Dashboard (Section C). Two summaries of where things stand.
//   Application status: one block per stage with its count. Each block links to the
//   Applications page filtered to that stage, which already handles ?stage=.
//   Skills progress: how many skills your active jobs need that you have, and the
//   missing ones, most needed first. Rejected jobs don't count.
export default async function Dashboard() {
  const [counts, progress] = await Promise.all([getStageCounts(), getSkillsProgress()]);

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Overview</p>
          <h1>Dashboard</h1>
        </div>
      </div>

      <section className="detail-card">
        <h2>Application status</h2>
        <ul className="stage-blocks">
          {counts.map((c) => (
            <li key={c.stage}>
              <Link href={`/applications?stage=${c.stage}`}>
                <span className={`stage-pill stage-${c.stage.toLowerCase()}`}>{c.stage}</span>
                <strong>{c.count}</strong>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="detail-card">
        <h2>Skills progress</h2>
        {progress.neededCount === 0 ? (
          <p className="muted-copy">
            None of your active jobs list any skills yet. Add a job with its posting text
            and its skills show up here.
          </p>
        ) : (
          <>
            <p>
              You have <strong>{progress.haveCount}</strong> of {progress.neededCount} skills
              your active jobs need.
            </p>
            {progress.missing.length === 0 ? (
              <p className="muted-copy">Nothing missing. Every skill they ask for is one you have.</p>
            ) : (
              <ul className="skills-to-learn">
                {progress.missing.map((s) => (
                  <li key={s.id}>
                    <Link href={`/skills/${s.id}`}>{s.name}</Link>
                    <span className="muted-copy">
                      {" "}
                      needed by {s.job_count} job{s.job_count === 1 ? "" : "s"}
                    </span>
                    <br />
                    <small>{s.plan ? `Plan: ${s.plan}` : "No plan yet"}</small>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </div>
  );
}
