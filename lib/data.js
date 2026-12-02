import { connection } from "next/server";
import { db } from "./db";
import { requireUserId } from "./auth";
import { findSkills } from "./skills";

// Every page and server route reads and writes data through these functions.
// They are async on purpose. node:sqlite answers immediately, but if we switch to
// MariaDB later its driver is async, and only this file would need to change.
//
// await connection() tells Next.js the result depends on the current request, so
// pages show fresh data instead of what existed when the app was built.
//
// Every function is scoped to the logged-in user. A row that belongs to someone
// else looks exactly like a row that doesn't exist.

export const STAGES = ["Saved", "Applied", "Interview", "Offer", "Rejected"];

// node:sqlite rows have no prototype, which React can't pass to client components.
// Copying them into plain objects avoids that, and turns have (0/1) into true/false.
function plain(row) {
  const copy = { ...row };
  if ("have" in copy) copy.have = copy.have === 1;
  return copy;
}

export async function getApplications() {
  await connection();
  const userId = await requireUserId();
  return db
    .prepare(
      `SELECT id, company, role, stage, created_at
       FROM applications
       WHERE user_id = ?
       ORDER BY created_at DESC, id DESC`
    )
    .all(userId)
    .map(plain);
}

// Returns null when no application has this id, or it belongs to another user.
export async function getApplication(id) {
  await connection();
  const userId = await requireUserId();
  const row = db
    .prepare("SELECT * FROM applications WHERE id = ? AND user_id = ?")
    .get(id, userId);
  if (!row) return null;

  // The application is confirmed to be this user's, so its child rows are too.
  const application = plain(row);
  application.stageChanges = db
    .prepare(
      `SELECT stage, changed_at FROM stage_changes
       WHERE application_id = ? ORDER BY changed_at, id`
    )
    .all(id)
    .map(plain);
  application.skills = db
    .prepare(
      `SELECT s.id, s.name, COALESCE(u.have, 0) AS have
       FROM skills s
       JOIN application_skills a ON a.skill_id = s.id
       LEFT JOIN user_skills u ON u.skill_id = s.id AND u.user_id = ?
       WHERE a.application_id = ?
       ORDER BY s.name`
    )
    .all(userId, id)
    .map(plain);

  // The projects that prove each skill, so the skills gap can show its evidence.
  const projectsFor = db.prepare(
    `SELECT p.id, p.name FROM projects p
     JOIN project_skills ps ON ps.project_id = p.id
     WHERE ps.skill_id = ? AND p.user_id = ? ORDER BY p.name`
  );
  for (const skill of application.skills) {
    skill.projects = projectsFor.all(skill.id, userId).map(plain);
  }
  return application;
}

export async function getProjects() {
  await connection();
  const userId = await requireUserId();
  const projects = db
    .prepare(
      "SELECT * FROM projects WHERE user_id = ? ORDER BY updated_at DESC, id DESC"
    )
    .all(userId)
    .map(plain);
  const skillsFor = db.prepare(
    `SELECT s.id, s.name FROM skills s
     JOIN project_skills p ON p.skill_id = s.id
     WHERE p.project_id = ? ORDER BY s.name`
  );
  for (const project of projects) {
    project.skills = skillsFor.all(project.id).map(plain);
  }
  return projects;
}

// Each skill with whether this user has it, how many of their jobs need it, and
// how many of their projects show it.
export async function getSkills() {
  await connection();
  const userId = await requireUserId();
  return db
    .prepare(
      `SELECT s.id, s.name, s.aliases,
         COALESCE(u.have, 0) AS have,
         COALESCE(u.plan, '') AS plan,
         (SELECT COUNT(*) FROM application_skills a
            JOIN applications ap ON ap.id = a.application_id
            WHERE a.skill_id = s.id AND ap.user_id = ?) AS job_count,
         (SELECT COUNT(*) FROM project_skills p
            JOIN projects pr ON pr.id = p.project_id
            WHERE p.skill_id = s.id AND pr.user_id = ?) AS project_count
       FROM skills s
       LEFT JOIN user_skills u ON u.skill_id = s.id AND u.user_id = ?
       ORDER BY s.name`
    )
    .all(userId, userId, userId)
    .map(plain);
}

// Every stage with its count, including stages that have no jobs yet.
export async function getStageCounts() {
  await connection();
  const userId = await requireUserId();
  const rows = db
    .prepare(
      `SELECT stage, COUNT(*) AS count FROM applications
       WHERE user_id = ? GROUP BY stage`
    )
    .all(userId);
  const counts = Object.fromEntries(rows.map((r) => [r.stage, r.count]));
  return STAGES.map((stage) => ({ stage, count: counts[stage] ?? 0 }));
}

// Skills progress for the dashboard. Looks at every skill the user's active jobs ask
// for (any stage but Rejected) and returns how many of them the user has, plus the
// missing ones, most needed first, each with its plan and how many jobs need it.
export async function getSkillsProgress() {
  await connection();
  const userId = await requireUserId();
  const needed = db
    .prepare(
      `SELECT s.id, s.name,
         COALESCE(u.have, 0) AS have,
         COALESCE(u.plan, '') AS plan,
         COUNT(*) AS job_count
       FROM skills s
       JOIN application_skills x ON x.skill_id = s.id
       JOIN applications a ON a.id = x.application_id
       LEFT JOIN user_skills u ON u.skill_id = s.id AND u.user_id = ?
       WHERE a.user_id = ? AND a.stage <> 'Rejected'
       GROUP BY s.id
       ORDER BY job_count DESC, s.name`
    )
    .all(userId, userId)
    .map(plain);
  return {
    neededCount: needed.length,
    haveCount: needed.filter((s) => s.have).length,
    missing: needed.filter((s) => !s.have),
  };
}

// True when this application or project belongs to the user. Writes below get their
// ids from hidden form fields, so they check ownership before touching anything.
function ownsApplication(id, userId) {
  return !!db.prepare("SELECT 1 FROM applications WHERE id = ? AND user_id = ?").get(id, userId);
}

function ownsProject(id, userId) {
  return !!db.prepare("SELECT 1 FROM projects WHERE id = ? AND user_id = ?").get(id, userId);
}

// Marks a skill as one the user has, unless they already set have by hand on the
// skill's page. Creates the user's row for that skill if there isn't one yet.
const MARK_HAVE = `INSERT INTO user_skills (user_id, skill_id, have) VALUES (?, ?, 1)
  ON CONFLICT (user_id, skill_id) DO UPDATE SET have = 1 WHERE have_set_by_user = 0`;

// Finds the skills mentioned in a job's posting text and links them to that job.
// Section B calls this right after saving a new job, or after editing its posting text.
// Skills already linked stay linked, so ones added by hand aren't lost.
// Returns the skills it found.
//
// Writes like this one run from Server Actions, not while a page renders, so they
// don't need await connection().
export async function matchApplicationSkills(applicationId, postingText) {
  const userId = await requireUserId();
  if (!ownsApplication(applicationId, userId)) return [];
  const skills = db.prepare("SELECT id, name, aliases FROM skills").all().map(plain);
  const found = findSkills(postingText, skills);
  const link = db.prepare(
    "INSERT OR IGNORE INTO application_skills (application_id, skill_id) VALUES (?, ?)"
  );
  for (const skill of found) link.run(applicationId, skill.id);
  return found;
}

// The repo URL of each of the user's projects that has one, so the import can mark
// repos already saved.
export async function getProjectRepoUrls() {
  const userId = await requireUserId();
  return db
    .prepare("SELECT repo_url FROM projects WHERE user_id = ? AND repo_url IS NOT NULL")
    .all(userId)
    .map((r) => r.repo_url);
}

// Saves repos from the GitHub import as the user's projects. A repo they imported
// before is updated instead of added twice. Each repo's languages that match a skill
// are linked to the project, and those skills are marked as ones the user has, unless
// they already set that skill's have by hand.
// repos is a list of { name, description, url, updatedAt, languages }.
// Returns the names of the skills that were linked.
export async function importGithubProjects(repos) {
  const userId = await requireUserId();
  const skills = db.prepare("SELECT id, name, aliases FROM skills").all().map(plain);
  const findProject = db.prepare("SELECT id FROM projects WHERE user_id = ? AND repo_url = ?");
  const insertProject = db.prepare(
    `INSERT INTO projects (user_id, name, description, repo_url, source, updated_at)
     VALUES (?, ?, ?, ?, 'github', ?)`
  );
  const updateProject = db.prepare(
    "UPDATE projects SET name = ?, description = ?, updated_at = ? WHERE id = ?"
  );
  const linkSkill = db.prepare(
    "INSERT OR IGNORE INTO project_skills (project_id, skill_id) VALUES (?, ?)"
  );
  const markHave = db.prepare(MARK_HAVE);
  const linked = new Set();

  // One transaction, so a failure partway through saves none of the repos.
  db.exec("BEGIN");
  try {
    for (const repo of repos) {
      const updatedAt = repo.updatedAt?.slice(0, 10) ?? null;
      const existing = findProject.get(userId, repo.url);
      let projectId;
      if (existing) {
        updateProject.run(repo.name, repo.description, updatedAt, existing.id);
        projectId = existing.id;
      } else {
        const result = insertProject.run(userId, repo.name, repo.description, repo.url, updatedAt);
        projectId = Number(result.lastInsertRowid);
      }

      for (const skill of findSkills(repo.languages.join(", "), skills)) {
        linkSkill.run(projectId, skill.id);
        markHave.run(userId, skill.id);
        linked.add(skill.name);
      }
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return [...linked];
}

// One skill with whether the user has it, their plan, and their jobs that need it
// and projects that prove it. Returns null when no skill has this id.
export async function getSkill(id) {
  await connection();
  const userId = await requireUserId();
  const row = db
    .prepare(
      `SELECT s.id, s.name, s.aliases,
         COALESCE(u.have, 0) AS have,
         COALESCE(u.plan, '') AS plan
       FROM skills s
       LEFT JOIN user_skills u ON u.skill_id = s.id AND u.user_id = ?
       WHERE s.id = ?`
    )
    .get(userId, id);
  if (!row) return null;

  const skill = plain(row);
  skill.applications = db
    .prepare(
      `SELECT a.id, a.company, a.role, a.stage FROM applications a
       JOIN application_skills x ON x.application_id = a.id
       WHERE x.skill_id = ? AND a.user_id = ? ORDER BY a.created_at DESC`
    )
    .all(id, userId)
    .map(plain);
  skill.projects = db
    .prepare(
      `SELECT p.id, p.name FROM projects p
       JOIN project_skills x ON x.project_id = p.id
       WHERE x.skill_id = ? AND p.user_id = ? ORDER BY p.name`
    )
    .all(id, userId)
    .map(plain);
  return skill;
}

// Adds a skill to the shared list, then checks every saved posting for just that
// skill, so jobs that already mention it pick it up. Other skills aren't re-matched,
// so ones removed from a job by hand stay removed. If a skill with that name exists
// (ignoring capitals), nothing is added. Returns the id of the new or existing skill.
export async function createSkill(name, aliases) {
  const existing = db.prepare("SELECT id FROM skills WHERE name = ?").get(name);
  if (existing) return existing.id;

  const id = Number(
    db.prepare("INSERT INTO skills (name, aliases) VALUES (?, ?)").run(name, aliases).lastInsertRowid
  );
  const link = db.prepare("INSERT INTO application_skills (application_id, skill_id) VALUES (?, ?)");
  for (const p of db.prepare("SELECT id, posting_text FROM applications").all()) {
    if (findSkills(p.posting_text, [{ name, aliases }]).length) link.run(p.id, id);
  }
  return id;
}

// Saves the parts of a skill the user can edit on its page. aliases is shared by
// everyone, while have and plan are the user's own. Saving also records that the user
// chose have themselves, so imports and project links won't change it later.
export async function updateSkill(id, { aliases, have, plan }) {
  const userId = await requireUserId();
  db.prepare("UPDATE skills SET aliases = ? WHERE id = ?").run(aliases, id);
  db.prepare(
    `INSERT INTO user_skills (user_id, skill_id, have, have_set_by_user, plan)
     VALUES (?, ?, ?, 1, ?)
     ON CONFLICT (user_id, skill_id)
     DO UPDATE SET have = excluded.have, have_set_by_user = 1, plan = excluded.plan`
  ).run(userId, id, have ? 1 : 0, plan);
}

// Links one of the user's projects as proof of a skill. A project that proves a skill
// means they have it, unless they already set have themselves on the skill's page.
export async function linkProjectSkill(projectId, skillId) {
  const userId = await requireUserId();
  if (!ownsProject(projectId, userId)) return;
  db.prepare("INSERT OR IGNORE INTO project_skills (project_id, skill_id) VALUES (?, ?)").run(
    projectId,
    skillId
  );
  db.prepare(MARK_HAVE).run(userId, skillId);
}

export async function unlinkProjectSkill(projectId, skillId) {
  const userId = await requireUserId();
  if (!ownsProject(projectId, userId)) return;
  db.prepare("DELETE FROM project_skills WHERE project_id = ? AND skill_id = ?").run(
    projectId,
    skillId
  );
}

// Adds or removes a skill on one of the user's jobs by hand, for when matching missed
// it or got it wrong.
export async function addApplicationSkill(applicationId, skillId) {
  const userId = await requireUserId();
  if (!ownsApplication(applicationId, userId)) return;
  db.prepare(
    "INSERT OR IGNORE INTO application_skills (application_id, skill_id) VALUES (?, ?)"
  ).run(applicationId, skillId);
}

export async function removeApplicationSkill(applicationId, skillId) {
  const userId = await requireUserId();
  if (!ownsApplication(applicationId, userId)) return;
  db.prepare("DELETE FROM application_skills WHERE application_id = ? AND skill_id = ?").run(
    applicationId,
    skillId
  );
}

// One of the user's projects with its skills, for the project page. Returns null
// when no project has this id, or it belongs to another user.
// Each skill also says whether the user has it, whether they set that by hand, and
// whether this is the only project of theirs that proves it. The delete form uses
// those to offer marking skills as not had once their only proof is gone.
export async function getProject(id) {
  await connection();
  const userId = await requireUserId();
  const row = db.prepare("SELECT * FROM projects WHERE id = ? AND user_id = ?").get(id, userId);
  if (!row) return null;

  const project = plain(row);
  project.skills = db
    .prepare(
      `SELECT s.id, s.name,
         COALESCE(u.have, 0) AS have,
         COALESCE(u.have_set_by_user, 0) AS have_set_by_user,
         NOT EXISTS (
           SELECT 1 FROM project_skills o
           JOIN projects op ON op.id = o.project_id
           WHERE o.skill_id = s.id AND op.user_id = ? AND op.id <> ?
         ) AS only_proof
       FROM skills s
       JOIN project_skills x ON x.skill_id = s.id
       LEFT JOIN user_skills u ON u.skill_id = s.id AND u.user_id = ?
       WHERE x.project_id = ?
       ORDER BY s.name`
    )
    .all(userId, id, userId, id)
    .map((s) => ({ ...plain(s), only_proof: s.only_proof === 1 }));
  return project;
}

// True when another of the user's projects already uses this link. Projects are
// matched by link on GitHub import, so two projects can't share one.
function linkTaken(userId, repoUrl, exceptId = 0) {
  if (!repoUrl) return false;
  return !!db
    .prepare("SELECT 1 FROM projects WHERE user_id = ? AND repo_url = ? AND id <> ?")
    .get(userId, repoUrl, exceptId);
}

// Adds a project by hand, with the skills that were checked. Each skill is linked
// and marked as one the user has, the same as linking a project anywhere else.
// Returns { id }, or { error } when the link is already used by another project.
export async function createProject({ name, description, repoUrl }, skillIds) {
  const userId = await requireUserId();
  if (linkTaken(userId, repoUrl)) {
    return { error: "Another of your projects already has that link." };
  }

  const link = db.prepare("INSERT OR IGNORE INTO project_skills (project_id, skill_id) VALUES (?, ?)");
  const markHave = db.prepare(MARK_HAVE);
  const realSkill = db.prepare("SELECT 1 FROM skills WHERE id = ?");

  // One transaction, so the project and its skills are saved together or not at all.
  db.exec("BEGIN");
  try {
    const id = Number(
      db
        .prepare(
          `INSERT INTO projects (user_id, name, description, repo_url, source, updated_at)
           VALUES (?, ?, ?, ?, 'manual', date('now'))`
        )
        .run(userId, name, description, repoUrl || null).lastInsertRowid
    );
    for (const skillId of skillIds) {
      if (!realSkill.get(skillId)) continue;
      link.run(id, skillId);
      markHave.run(userId, skillId);
    }
    db.exec("COMMIT");
    return { id };
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

// Saves edits to one of the user's projects. Returns { error } when the project
// isn't theirs or the link is taken, otherwise {}.
export async function updateProject(id, { name, description, repoUrl }) {
  const userId = await requireUserId();
  if (!ownsProject(id, userId)) return { error: "That project could not be found." };
  if (linkTaken(userId, repoUrl, id)) {
    return { error: "Another of your projects already has that link." };
  }
  db.prepare(
    "UPDATE projects SET name = ?, description = ?, repo_url = ? WHERE id = ? AND user_id = ?"
  ).run(name, description, repoUrl || null, id, userId);
  return {};
}

// Deletes one of the user's projects. Its skill links go with it (ON DELETE CASCADE).
// With clearSkills, the skills this project was the only proof of are marked as
// not had, except ones the user set by hand on the skill's page. Their plan stays.
// Returns false when the project isn't theirs.
export async function deleteProject(id, clearSkills) {
  const userId = await requireUserId();
  const project = await getProject(id);
  if (!project) return false;

  const toClear = clearSkills
    ? project.skills.filter((s) => s.have && s.only_proof && !s.have_set_by_user)
    : [];
  const unmark = db.prepare("UPDATE user_skills SET have = 0 WHERE user_id = ? AND skill_id = ?");

  db.exec("BEGIN");
  try {
    for (const skill of toClear) unmark.run(userId, skill.id);
    db.prepare("DELETE FROM projects WHERE id = ? AND user_id = ?").run(id, userId);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return true;
}

// Section B: application mutations. Keep SQL and user scoping in this file so
// application pages and Server Actions never access the database directly.
//
// New applications start in Saved, and that initial stage is recorded in the
// same transaction as the application row. Later stage changes add history rows.
export async function createApplication({ company, role, postingUrl, postingText, notes }) {
  const userId = await requireUserId();

  db.exec("BEGIN");
  try {
    const result = db
      .prepare(
        `INSERT INTO applications
          (user_id, company, role, posting_url, posting_text, stage, notes)
         VALUES (?, ?, ?, ?, ?, 'Saved', ?)`
      )
      .run(userId, company, role, postingUrl || null, postingText, notes);
    const applicationId = Number(result.lastInsertRowid);

    db.prepare(
      "INSERT INTO stage_changes (application_id, stage) VALUES (?, 'Saved')"
    ).run(applicationId);

    db.exec("COMMIT");
    return applicationId;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

// Returns null if the application is missing or belongs to another user.
// The result also tells the Server Action whether skill matching must run again.
export async function updateApplication(
  id,
  { company, role, postingUrl, postingText, notes }
) {
  const userId = await requireUserId();
  const existing = db
    .prepare("SELECT posting_text FROM applications WHERE id = ? AND user_id = ?")
    .get(id, userId);
  if (!existing) return null;

  db.prepare(
    `UPDATE applications
     SET company = ?, role = ?, posting_url = ?, posting_text = ?, notes = ?
     WHERE id = ? AND user_id = ?`
  ).run(company, role, postingUrl || null, postingText, notes, id, userId);

  return { postingTextChanged: existing.posting_text !== postingText };
}

// Changes the current stage and records the date. Re-selecting the current stage
// is a no-op, so the history doesn't fill with duplicate entries.
export async function changeApplicationStage(id, stage) {
  const userId = await requireUserId();
  if (!STAGES.includes(stage)) return false;

  const existing = db
    .prepare("SELECT stage FROM applications WHERE id = ? AND user_id = ?")
    .get(id, userId);
  if (!existing) return false;
  if (existing.stage === stage) return true;

  db.exec("BEGIN");
  try {
    db.prepare("UPDATE applications SET stage = ? WHERE id = ? AND user_id = ?").run(
      stage,
      id,
      userId
    );
    db.prepare("INSERT INTO stage_changes (application_id, stage) VALUES (?, ?)").run(
      id,
      stage
    );
    db.exec("COMMIT");
    return true;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

// Deleting the parent application also removes its stage history and skill links
// through the ON DELETE CASCADE relationships in db/schema.sql.
export async function deleteApplication(id) {
  const userId = await requireUserId();
  const result = db
    .prepare("DELETE FROM applications WHERE id = ? AND user_id = ?")
    .run(id, userId);
  return result.changes > 0;
}
