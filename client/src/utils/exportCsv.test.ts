import { describe, expect, it } from "vitest";
import { tasksToCsv } from "./exportCsv";
import type { Task } from "../types";

const makeTask = (overrides: Partial<Task> = {}): Task => ({
  _id: "task-1",
  project: "project-1",
  key: "CLD-1",
  title: "Set up VPC",
  status: "todo",
  priority: "high",
  position: 0,
  createdAt: "2026-12-01T00:00:00.000Z",
  ...overrides,
});

describe("tasksToCsv", () => {
  it("writes a header row even with no tasks", () => {
    expect(tasksToCsv([])).toBe(
      "Key,Title,Status,Priority,Assignee,Due Date,Comments,Completed By,Completed At,Created At",
    );
  });

  it("maps a task to a row with a readable status", () => {
    const csv = tasksToCsv([makeTask()]);
    expect(csv.split("\n")[1]).toBe(
      "CLD-1,Set up VPC,To Do,high,,,0,,,2026-12-01",
    );
  });

  it("escapes commas and quotes in titles", () => {
    const csv = tasksToCsv([makeTask({ title: 'Fix "login", then deploy' })]);
    expect(csv).toContain('"Fix ""login"", then deploy"');
  });

  it("includes assignee, comments, and completion info", () => {
    const csv = tasksToCsv([
      makeTask({
        status: "done",
        assignee: { _id: "u1", name: "JB", email: "jb@example.com" },
        commentCount: 3,
        completedBy: { _id: "u1", name: "JB", email: "jb@example.com" },
        completedAt: "2026-12-10T00:00:00.000Z",
      }),
    ]);
    expect(csv.split("\n")[1]).toBe(
      "CLD-1,Set up VPC,Done,high,JB,,3,JB,2026-12-10,2026-12-01",
    );
  });
});
