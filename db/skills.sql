-- Extra skills for the shared list, beyond the sample ones in seed.sql.
-- npm run db:setup runs this on new and existing databases. INSERT OR IGNORE skips
-- any skill whose name is already there, so running it again changes nothing and
-- never touches anyone's jobs, projects or skills.
-- Skip names and aliases that are everyday words, like Go, C, R or "rest". Matching
-- is by whole word, so "Go" would match "go" in any sentence. To add a skill for
-- everyone, add a row here.

INSERT OR IGNORE INTO skills (name, aliases) VALUES
  ('TypeScript', 'ts'),
  ('HTML', 'html5'),
  ('CSS', 'css3'),
  ('Node.js', 'node, nodejs'),
  ('Next.js', 'nextjs'),
  ('C++', 'cpp'),
  ('C#', 'csharp, .net'),
  ('Rust', ''),
  ('Kotlin', ''),
  ('Swift', ''),
  ('PHP', ''),
  ('MongoDB', 'mongo'),
  ('REST APIs', 'restful, rest api'),
  ('GraphQL', ''),
  ('Linux', 'unix, bash'),
  ('Kubernetes', 'k8s'),
  ('Azure', ''),
  ('CI/CD', 'github actions, jenkins'),
  ('Agile', 'scrum');
