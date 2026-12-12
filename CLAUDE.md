# Stepladder (demo-nami-lms)

A small LMS for Launchpad Works' volunteers: admins write courses of rich-text pages and set them Draft or Live; learners read a Live course one page at a time and complete it. A training demo: the company, people and courses are fictional.

@AGENTS.md

## Commands
- Run: `npm run dev:local` (its own Postgres, saved in `.data/`; app on :3000; seeds on first run)
- Fast tests: `npm test` (unit tests for `lib/domain`, data tests for `lib/data` on their own in-memory Postgres) · Types: `npm run typecheck` · Lint: `npm run lint` · Browser tests: `npm run test:e2e` (own in-memory Postgres on :5433, app on :3100)
- Local database: `npm run db:migrate` · `npm run db:reset` (destructive: back to the seed)
- Harness checks: `npm run check:harness`

## Hard rules
- Don't read `.env` or `.env.*`. Why: they can hold real connection strings. (Enforced by deny rules and the `protect-secrets` hook.)
- Never edit a migration that's already committed; add the next numbered file. Why: it may already have run on a database. (Enforced by the `protect-migrations` hook.)
- The fast tests pass before you say you're done. (Enforced by the Stop hook.)
- A person says yes before any new dependency, database command, push or deploy. (Enforced by ask rules.)
- Data stays fictional: `@example.org` emails, made-up names. Why: the repo is shown and shared in training.

## Where things are
- Steering (rules, architecture, schema meanings, conventions): `steering/README.md` says what each file holds and which skill loads it.
- Features: `specs/<feature>/`. Read its `state.md` first.
- Review rules for every reviewer: `REVIEW.md`.
- Rules for one kind of file load on their own when you open one (`.claude/rules/`).

## Gotchas
- `.env` points at the local database from `npm run dev:local`. The deployed demo's database on Railway is reached only through the Railway CLI. Never point local work at a shared database.
- Next.js 16 with Cache Components: APIs differ from what you may know. Check `node_modules/next/dist/docs/` before using one you're unsure of.

## Working here
- Features go through `/tech-design` → `/plan-tasks` → `/build-feature` → `/review-code` → `/open-pr`, one planned PR at a time. A person starts each one. Building happens on a branch named after the feature (`/build-feature` creates it). `/deploy-demo` then puts a reviewed feature on the demo site; it stands in for a deploy pipeline.
- If a spec is unclear, ask; don't guess. Do what the approved tasks say, nothing more.

<!-- Maintainers: one line per fact, with its reason. Before adding, ask: could Claude find this in the code,
     would it look, is it already enforced? Area or file-type rules → .claude/rules/. Procedures → skills.
     Rules the reviewer cites → steering/coding-rules.md. Owner: @eng-leads. -->
