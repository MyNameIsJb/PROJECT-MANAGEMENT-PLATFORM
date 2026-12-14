import type { Task } from "../types";

const STATUS_LABELS: Record<Task["status"], string> = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Done",
};

const escapeCsv = (value: string): string =>
  /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;

export const tasksToCsv = (tasks: Task[]): string => {
  const header = [
    "Key",
    "Title",
    "Status",
    "Priority",
    "Assignee",
    "Due Date",
    "Comments",
    "Completed By",
    "Completed At",
    "Created At",
  ];

  const rows = tasks.map((task) => [
    task.key,
    task.title,
    STATUS_LABELS[task.status],
    task.priority,
    task.assignee?.name ?? "",
    task.dueDate ? task.dueDate.slice(0, 10) : "",
    String(task.commentCount ?? 0),
    task.completedBy?.name ?? "",
    task.completedAt ? task.completedAt.slice(0, 10) : "",
    task.createdAt.slice(0, 10),
  ]);

  return [header, ...rows]
    .map((row) => row.map(escapeCsv).join(","))
    .join("\n");
};

export const downloadCsv = (filename: string, csv: string): void => {
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};
