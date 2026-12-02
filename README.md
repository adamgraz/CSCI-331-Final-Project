# Application and Project Tracker

A CSCI 331 final project. Track the jobs you apply to, the projects you've built, and the skills that connect them. The app reads each job posting, finds the skills it asks for, and shows which ones you have and which you still need.

**Live site:** http://csci331vm.cs.montana.edu:3089 (needs the MSU VPN)

**Demo login:** username `demo`, password `demo-password`. You can also sign up for your own account.

## Features

- **Accounts.** Sign up and log in. Each user only sees their own jobs, projects and skills.
- **Dashboard.** How many jobs are at each stage, and the skills your active jobs need that you don't have yet.
- **Applications.** Add, edit and delete jobs. Move them through Saved, Applied, Interview, Offer and Rejected, with the date of each change. Search, filter and sort the list.
- **Skills gap.** Each job's page shows which of its skills you have, the projects that prove them, and which are missing.
- **Projects.** Import your public GitHub repos, where each repo's languages become skills. Or add a project by hand. Edit, delete, search and filter them.
- **Skills.** Every skill with whether you have it and how many jobs and projects use it. Write a plan for each one, and search and filter the list.

## Tech stack

| Part | What we used |
|---|---|
| Framework | Next.js 16 with React 19, written in JavaScript |
| Server | Node.js 24, running Server Components and Server Actions |
| Database | SQLite, through the `node:sqlite` module built into Node |
| Outside API | GitHub REST API, for the project import |
| Login | Passwords hashed with scrypt, sessions stored in the database |
| Styling | Plain CSS in `app/globals.css` |

## Run it locally

You need Node.js 24 or newer. Nothing else needs installing.

```bash
git clone https://github.com/adamgraz/CSCI-331-Final-Project.git
cd CSCI-331-Final-Project
npm install
npm run db:setup
npm run dev
```

Open http://localhost:3000 and log in as `demo` / `demo-password`.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Runs the app locally. Changes show up as you save. |
| `npm run build` | Builds the production version. Run it before you push, since it catches errors `dev` misses. |
| `npm run start` | Runs the built version. This is what the server uses. |
| `npm run db:setup` | Creates the database with sample data and the demo login. If the database already exists, it only adds missing skills. Safe to run anytime. |
| `npm run db:reset` | Deletes the database and builds it again. All data is lost. Never run this on the server. |
| `npm run check:skills` | Tests the skill matching |

## How the code is organized

| Folder | What's in it |
|---|---|
| `app/` | One folder per page. `app/skills/page.js` is the `/skills` page. Each `actions.js` holds that section's Server Actions, the functions forms call on the server. |
| `app/components/` | Pieces shared between pages |
| `lib/` | Server-only code. `data.js` has every database query, `auth.js` handles logins, `github.js` calls GitHub, and `skills.js` finds skills in text. |
| `db/` | `schema.sql` defines the tables, `seed.sql` is the sample data, and `skills.sql` is the shared list of extra skills |
| `scripts/` | Database setup and the skill matching test |

A few rules keep it simple:

- **Only `lib/data.js` talks to the database.** Pages and actions call its functions and never write SQL.
- **Every query is limited to the logged-in user.** Each function calls `requireUserId()` and filters by `user_id`. If you're not logged in, you're sent to `/login`.
- **Files with `"use client"` run in the browser.** Everything else runs on the server.

## Database

The database is one file, `data/app.db`. It isn't in git.

| Table | What it holds |
|---|---|
| `users`, `sessions` | Accounts and who's logged in |
| `applications` | Jobs: company, role, posting link and text, stage, notes |
| `stage_changes` | The date of each stage change |
| `projects` | Projects, either imported from GitHub or added by hand |
| `skills` | The skill list everyone shares, with other names like `js` for JavaScript |
| `user_skills` | Each user's own answer to "do I have this skill?", and their plan |
| `application_skills` | Which skills each job needs |
| `project_skills` | Which skills each project shows |

To add a skill for everyone, add a row to `db/skills.sql` and run `npm run db:setup`. To change a table, edit `db/schema.sql`, tell the team, and have everyone run `npm run db:reset` on their own computer.

## Who built what

| Area | Who |
|---|---|
| Starter project, database setup, skills pages, skills gap, skill matching, GitHub import, dashboard, projects pages | Adam |
| Applications pages: add, edit, delete, stages, search and filters | Carter |
| Accounts: sign up, log in, sessions, per-user data | Owen |

## Working together

- Work on your own branch and open a pull request into `main` when a piece works.
- Pull `main` often so your branch doesn't fall behind.
- Commit small pieces from your own GitHub account. Each person's commit history is graded.
- Run `npm run build` before you push.
- Need new data? Add an `async` function to `lib/data.js` instead of writing SQL in a page.
- Every new page folder needs a `loading.js` with `export { default } from "@/app/loading";`.

## Deploying to the course server

The app runs on port 3089, inside a tmux session named `final`. To update it, run `tmux attach -t final`, press Ctrl+C to stop the app, then run:

```bash
git pull
npm install
npm run db:setup
npm run build
PORT=3089 npm run start
```

Press Ctrl+B, then D, to leave it running. If the server restarts, start a new session with `tmux new -s final` and run the last command again.
