# Section B changes

These changes were made on top of the updated repository ZIP. The existing Section A
skills matcher, `SkillsGap` component, authentication, database schema, and project/skills
pages were preserved.

## Implemented

- `/applications`: server-rendered search by company or role, a filter for the five
  supported stages, and sorting by date, company, role, or stage.
- `/applications/new`: create form with browser and server validation.
- `/applications/[id]/edit`: edit form for company, role, posting URL/text, and notes.
- `/applications/[id]`: job posting link/text, notes, edit link, stage update form,
  dated stage history, and delete confirmation.
- Server Actions in `app/applications/actions.js` for create, update, stage changes,
  and delete.
- User-scoped database functions appended to `lib/data.js`.
- New route loading files re-export the shared app loading component.

## Section A integration preserved

- The detail page still passes the complete `getApplication(id)` result to
  `<SkillsGap application={application} />`.
- Creating an application calls `matchApplicationSkills(id, postingText)` after save.
- Editing calls `matchApplicationSkills` only when the posting text changes.
- Matching uses the existing Section A function, which adds newly detected skills
  without deleting manually linked skills.
- No database schema changes were made.

## Notes

- New applications begin in `Saved`, and that initial state is recorded in
  `stage_changes`.
- Selecting the current stage again does not create a duplicate history record.
- Deleting an application relies on the existing `ON DELETE CASCADE` relationships
  to remove stage history and application-skill links.
- Search, sort, and stage filtering use query parameters and work in a server-rendered
  form without requiring a client-side component.

## Verification limitation

The source was reviewed against the repository's current conventions and files. A full
Next.js build could not be run in the available environment: the repository requires
Node.js 24 or newer, while the available runtime is Node.js 22.16.0, and installing the
locked dependencies did not complete before the environment timeout.
