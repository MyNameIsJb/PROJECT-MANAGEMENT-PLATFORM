import { describe, expect, it } from "vitest";
import { getDueState, timeAgo, toDateInput } from "./dates";

const localDate = (offsetDays: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const ago = (ms: number) => new Date(Date.now() - ms).toISOString();

describe("toDateInput", () => {
  it("returns the date part of an ISO string", () => {
    expect(toDateInput("2026-12-11T08:30:00.000Z")).toBe("2026-12-11");
  });

  it("returns empty string for missing values", () => {
    expect(toDateInput(undefined)).toBe("");
    expect(toDateInput(null)).toBe("");
  });
});

describe("getDueState", () => {
  it("returns null when there is no due date", () => {
    expect(getDueState(null, "todo")).toBeNull();
  });

  it("returns null for done tasks, even past due", () => {
    expect(getDueState(localDate(-3), "done")).toBeNull();
  });

  it("flags yesterday as overdue", () => {
    expect(getDueState(localDate(-1), "todo")).toBe("overdue");
  });

  it("flags today as today", () => {
    expect(getDueState(localDate(0), "in_progress")).toBe("today");
  });

  it("flags tomorrow as upcoming", () => {
    expect(getDueState(localDate(1), "todo")).toBe("upcoming");
  });
});

describe("timeAgo", () => {
  it("says just now under a minute", () => {
    expect(timeAgo(ago(30_000))).toBe("just now");
  });

  it("reports minutes", () => {
    expect(timeAgo(ago(5 * 60_000))).toBe("5m ago");
  });

  it("reports hours", () => {
    expect(timeAgo(ago(3 * 60 * 60_000))).toBe("3h ago");
  });

  it("reports days", () => {
    expect(timeAgo(ago(2 * 24 * 60 * 60_000))).toBe("2d ago");
  });
});
