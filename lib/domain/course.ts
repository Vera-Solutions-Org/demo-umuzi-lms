// Course rules. Pure functions, no database, so they're quick to test.

export const COURSE_STATUSES = ["draft", "live"] as const;
export type CourseStatus = (typeof COURSE_STATUSES)[number];

export type RuleResult = { ok: true } | { ok: false; reason: string };

export function parseStatus(value: unknown): CourseStatus | null {
  return COURSE_STATUSES.includes(value as CourseStatus) ? (value as CourseStatus) : null;
}

/** A course needs at least one page, then an exam, before learners can see it (AC-4). */
export function canGoLive(pageCount: number, questionCount: number): RuleResult {
  if (pageCount < 1) return { ok: false, reason: "Add at least one page before setting the course Live." };
  if (questionCount < 1) return { ok: false, reason: "Add an exam before setting the course Live." };
  return { ok: true };
}

export function slugify(title: string): string {
  const slug = title
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "course";
}

export type PageNav = {
  current: number;
  total: number;
  prev: number | null;
  next: number | null;
  isFirst: boolean;
  isLast: boolean;
  percent: number;
};

/** Where a learner is in a course (pages are numbered from 1). Null if that page doesn't exist. */
export function pageNav(current: number, total: number): PageNav | null {
  if (!Number.isInteger(current) || current < 1 || current > total) return null;
  return {
    current,
    total,
    prev: current > 1 ? current - 1 : null,
    next: current < total ? current + 1 : null,
    isFirst: current === 1,
    isLast: current === total,
    percent: Math.round((current / total) * 100),
  };
}
