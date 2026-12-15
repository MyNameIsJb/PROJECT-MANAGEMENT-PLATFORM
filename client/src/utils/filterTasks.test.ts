import { describe, expect, it } from "vitest";
import type { Task } from "../types";
import { EMPTY_FILTERS, filterTasks, hasActiveFilters } from "./filterTasks";

const alice = { _id: "u1", name: "Alice", email: "alice@test.com" };
const bob = { _id: "u2", name: "Bob", email: "bob@test.com" };

const makeTask = (overrides: Partial<Task>): Task => ({
  _id: "t0",
  project: "p1",
  key: "CLD-0",
  title: "Untitled",
  status: "todo",
  priority: "medium",
  position: 0,
  createdAt: "2026-12-01T00:00:00.000Z",
  ...overrides,
});

const tasks: Task[] = [
  makeTask({
    _id: "t1",
    key: "CLD-1",
    title: "Migrate database",
    description: "Move Mongo to Atlas",
    priority: "high",
    assignee: alice,
    dueDate: "2020-01-01T00:00:00.000Z",
  }),
  makeTask({
    _id: "t2",
    key: "CLD-2",
    title: "Design landing page",
    priority: "low",
    assignee: null,
  }),
  makeTask({
    _id: "t3",
    key: "CLD-3",
    title: "Fix login bug",
    priority: "high",
    assignee: bob,
    status: "done",
    dueDate: "2020-01-01T00:00:00.000Z",
  }),
];

const keys = (list: Task[]) => list.map((t) => t.key);

describe("filterTasks", () => {
  it("returns everything with empty filters", () => {
    expect(keys(filterTasks(tasks, EMPTY_FILTERS))).toEqual([
      "CLD-1",
      "CLD-2",
      "CLD-3",
    ]);
  });

  it("searches title case-insensitivitely", () => {
    expect(
      keys(filterTasks(tasks, { ...EMPTY_FILTERS, search: "DATABASE" })),
    ).toEqual(["CLD-1"]);
  });

  it("searches the task key", () => {
    expect(
      keys(filterTasks(tasks, { ...EMPTY_FILTERS, search: "cld-2" })),
    ).toEqual(["CLD-2"]);
  });

  it("searches the description", () => {
    expect(
      keys(filterTasks(tasks, { ...EMPTY_FILTERS, search: "atlas" })),
    ).toEqual(["CLD-1"]);
  });

  it("filters by assignee", () => {
    expect(
      keys(filterTasks(tasks, { ...EMPTY_FILTERS, assignee: "u1" })),
    ).toEqual(["CLD-1"]);
  });

  it("filters unassigned tasks", () => {
    expect(
      keys(filterTasks(tasks, { ...EMPTY_FILTERS, assignee: "unassigned" })),
    ).toEqual(["CLD-2"]);
  });

  it("filters by priority", () => {
    expect(
      keys(filterTasks(tasks, { ...EMPTY_FILTERS, priority: "high" })),
    ).toEqual(["CLD-1", "CLD-3"]);
  });

  it("overdueOnly excludes done tasks past their due date", () => {
    expect(
      keys(filterTasks(tasks, { ...EMPTY_FILTERS, overdueOnly: true })),
    ).toEqual(["CLD-1"]);
  });

  it("combines filters", () => {
    expect(
      keys(
        filterTasks(tasks, {
          ...EMPTY_FILTERS,
          search: "fix",
          priority: "high",
        }),
      ),
    ).toEqual(["CLD-3"]);
  });

  it("filters by label", () => {
    const labeled = [
      makeTask({ key: "CLD-1", labels: ["aws", "backend"] }),
      makeTask({ key: "CLD-2", labels: ["docs"] }),
      makeTask({ key: "CLD-3" }),
    ];
    expect(
      keys(filterTasks(labeled, { ...EMPTY_FILTERS, label: "aws" })),
    ).toEqual(["CLD-1"]);
  });

  it("counts a label filter as active", () => {
    expect(hasActiveFilters({ ...EMPTY_FILTERS, label: "aws" })).toBe(true);
  });
});

describe("hasActiveFilters", () => {
  it("is false for empty filters", () => {
    expect(hasActiveFilters(EMPTY_FILTERS)).toBe(false);
  });

  it("ignores a whitespace-only search", () => {
    expect(hasActiveFilters({ ...EMPTY_FILTERS, search: "  " })).toBe(false);
  });

  it("is true when any filter is set", () => {
    expect(hasActiveFilters({ ...EMPTY_FILTERS, overdueOnly: true })).toBe(
      true,
    );
  });
});
