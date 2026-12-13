# demo-nami-lms: Stepladder

Demo repo for NAMI's on-site AIDLC training (3 Dec 2026). **Demo only:** Launchpad Works (a job-readiness nonprofit) and every person and course in the data are fictional. No real or NAMI data.

Stepladder is Launchpad Works' small LMS for its volunteers, with two built-in personas (no sign-up, no passwords):

- **System Admin (Sam Ortiz):** creates courses, writes their pages (header + rich text), reorders them, and sets each course to Draft or Live.
- **Learner (Maya Thompson):** sees Live courses only, reads one page at a time, and after the last page takes the course's exam; submitting it completes the course and shows the score (one try). Progress isn't saved: leaving or refreshing starts again at page 1.

In the workshop we build the **Exam feature** on top of it.

## Run it

Needs Node 22.12+. No database install: local work uses PGlite (Postgres in Node). Railway hosts only the deployed demo.

```bash
npm install
cp .env.example .env      # points db:migrate / db:reset at the local database
npm run dev:local         # local Postgres (saved to .data/) + app on http://localhost:3000; seeds on first run
npm run db:migrate        # (second terminal) apply new migrations to the local database
npm run db:reset          # DESTRUCTIVE: back to the fictional seed (local database)
npm test                  # unit tests (lib/domain) + data tests (lib/data, their own in-memory Postgres)
npm run test:e2e          # browser tests: starts its own in-memory Postgres + app on :3100
```

`npm run test:e2e` also saves screenshots of every screen (desktop and phone) to `test-results/screens/`.

**Windows:** the same commands work in PowerShell. Two things first:
1. Install [Git for Windows](https://git-scm.com/download/win). Claude Code runs the skills' `` !`…` `` lines through its Git Bash; without it, every skill fails before it starts.
2. Run `claude update` (needs v2.1.331 or later; the stable channel is fine), then `npm run verify` once. It runs the harness check, the hook tests, the eval graders' self-tests and the fast tests; when it ends with tests passing, the setup works on this laptop.

**Railway (deployed demo):** a reviewed feature goes to the demo site with `/deploy-demo <feature>`. It stands in for a deploy pipeline and runs, in order: the gate checks, `railway run -s db-live -- npm run db:pending` (read-only: which migrations production hasn't run), `railway run -s db-live -- npm run db:migrate`, `railway up -s web --ci -m "…"`, then the read-only smoke test `BASE_URL=<deploy url> npx playwright test smoke` (the other specs skip themselves, because they write data). Each Railway command asks first. Migrations always run before the code is deployed. `npm run db:pending` on its own checks the local database. `npm run db:reset:reference` resets the `db-reference` database.

## Where things live

| Path | What |
|---|---|
| `app/` | Pages and Server Actions (Next.js App Router). `admin/` and `learn/` per persona |
| `components/app/`, `components/admin/` | App components (reader, finish step, editor, page list, …) |
| `components/ui/` | shadcn/ui components |
| `lib/domain/` | Pure business rules + unit tests |
| `lib/data/` | All database access (SQL) |
| `lib/personas.ts`, `lib/session.ts` | The two demo personas, and the cookie that says which one you are |
| `db/migrations/` | Schema, plain SQL, applied in name order |
| `db/seed/` | Fictional seed data |
| `e2e/` | Playwright browser tests and the test server |
| `CLAUDE.md`, `steering/`, `REVIEW.md` | What Claude needs that the code can't say; `steering/README.md` is the index |
| `.claude/` | The Build path: skills (`/tech-design`, `/plan-tasks`, `/build-feature`, `/review-code`, `/open-pr`, `/deploy-demo`, `/view-doc`), subagents, hooks, settings, check scripts |
| `specs/<feature>/` | One folder per feature: one-pager, acceptance criteria, then what the skills write |
| `.claude/skills/*/evals/` | Does each skill still do its job? Each eval lives with the skill it tests: `review-code/evals/` catches planted bugs (`npm run eval:reviewer`); `tech-design/evals/` asks about planted spec gaps instead of deciding them (`npm run eval:design`); `plan-tasks/evals/` small, ordered tasks that cover every AC (`npm run eval:tasks`). Each costs tokens; `npm run test:evals` checks the graders for free |

Harness checks: `npm run check:harness` (steering index, headers, rule IDs, no line numbers) and `npm run test:hooks` (piped-JSON cases for every hook); `npm run verify` runs both, the eval graders' self-tests (`npm run test:evals`) and `npm test`. Needs Claude Code v2.1.331 or later (stable channel). The `PreSkillShellCommand` hook event is left out on purpose: it needs 2.1.332, and on older versions a settings file naming it stops Claude Code at start.
