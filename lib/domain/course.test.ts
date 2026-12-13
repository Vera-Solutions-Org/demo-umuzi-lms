import { describe, expect, it } from "vitest";
import { canGoLive, pageNav, parseStatus, slugify } from "./course";

describe("canGoLive", () => {
  it("needs at least one page", () => {
    expect(canGoLive(0, 1)).toEqual({ ok: false, reason: "Add at least one page before setting the course Live." });
    expect(canGoLive(1, 1)).toEqual({ ok: true });
  });

  // Refused: pages but no exam. Checks that canGoLive keeps a course without questions off Live, with a reason (AC-4).
  it("AC-4 · refuses a course with pages and no exam", () => {
    expect(canGoLive(3, 0)).toEqual({ ok: false, reason: "Add an exam before setting the course Live." });
  });

  // Limit: one question accepted, as the fewest an exam can have. Checks that canGoLive lets such a course go Live (AC-4).
  it("AC-4 · accepts a course with pages and a one-question exam", () => {
    expect(canGoLive(3, 1)).toEqual({ ok: true });
  });

  // Refused: an exam but no pages. Checks that canGoLive still gives the page reason first (AC-4).
  it("AC-4 · a course with an exam but no pages still needs a page first", () => {
    expect(canGoLive(0, 2)).toEqual({ ok: false, reason: "Add at least one page before setting the course Live." });
  });
});

describe("parseStatus", () => {
  it("accepts only draft and live", () => {
    expect(parseStatus("draft")).toBe("draft");
    expect(parseStatus("live")).toBe("live");
    expect(parseStatus("archived")).toBeNull();
    expect(parseStatus(undefined)).toBeNull();
  });
});

describe("slugify", () => {
  it("makes a lowercase, dash-separated slug", () => {
    expect(slugify("  Volunteer Safety: Essentials! ")).toBe("volunteer-safety-essentials");
  });

  it("drops accents and keeps digits", () => {
    expect(slugify("Café 101")).toBe("cafe-101");
  });

  it("falls back to 'course' when nothing is left", () => {
    expect(slugify("!!!")).toBe("course");
  });
});

describe("pageNav", () => {
  it("describes a middle page", () => {
    expect(pageNav(2, 4)).toEqual({ current: 2, total: 4, prev: 1, next: 3, isFirst: false, isLast: false, percent: 50 });
  });

  it("has no previous on the first page and no next on the last", () => {
    expect(pageNav(1, 3)).toMatchObject({ prev: null, next: 2, isFirst: true, isLast: false });
    expect(pageNav(3, 3)).toMatchObject({ prev: 2, next: null, isFirst: false, isLast: true, percent: 100 });
  });

  it("returns null for a page that doesn't exist", () => {
    expect(pageNav(0, 3)).toBeNull();
    expect(pageNav(4, 3)).toBeNull();
    expect(pageNav(1.5, 3)).toBeNull();
    expect(pageNav(1, 0)).toBeNull();
  });
});
