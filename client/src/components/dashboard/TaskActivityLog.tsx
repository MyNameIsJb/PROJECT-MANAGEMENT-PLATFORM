import { useEffect, useState } from "react";
import type { ProjectMember, TaskActivity } from "../../types";
import { taskService } from "../../services/taskService";
import { timeAgo } from "../../utils/dates";

interface TaskActivityLogProps {
  taskId: string;
  members: ProjectMember[];
}

const STATUS_LABELS: Record<string, string> = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Done",
};

export default function TaskActivityLog({
  taskId,
  members,
}: TaskActivityLogProps) {
  const [entries, setEntries] = useState<TaskActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    taskService
      .getActivity(taskId)
      .then((data) => {
        if (!cancelled) setEntries(data);
      })
      .catch(() => {
        if (!cancelled) setError("Could not load activity");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [taskId]);

  const memberName = (id?: string | null) =>
    members.find((m) => m._id === id)?.name ?? "a former member";

  const describe = (entry: TaskActivity): string => {
    switch (entry.type) {
      case "created":
        return "created this task";
      case "moved":
        return `moved this task from ${STATUS_LABELS[entry.from ?? ""] ?? entry.from} to ${STATUS_LABELS[entry.to ?? ""] ?? entry.to}`;
      case "assigned":
        return `assigned this task to ${memberName(entry.to)}`;
      case "unassigned":
        return `unassigned ${memberName(entry.from)} from this task`;
      case "priority":
        return `changed the priority from ${entry.from} to ${entry.to}`;
      default:
        return entry.type;
    }
  };

  return (
    <div className="mt-6 border-t border-gray-800 pt-4">
      <h4 className="text-xs font-medium uppercase tracking-wider text-gray-400">
        Activity {entries.length > 0 && `(${entries.length})`}
      </h4>

      <div className="mt-3 max-h-60 space-y-3 overflow-y-auto pr-1">
        {loading ? (
          <p className="text-xs text-gray-500">Loading activity...</p>
        ) : error ? (
          <p className="text-xs text-red-400">{error}</p>
        ) : entries.length === 0 ? (
          <p className="text-xs text-gray-500">
            No activity recorded yet. Actions from now on will show up here.
          </p>
        ) : (
          entries.map((entry) => (
            <div key={entry._id} className="flex gap-3">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-gray-700 bg-gray-800 text-[11px] font-semibold uppercase text-gray-300">
                {entry.actor.name.charAt(0)}
              </div>
              <p className="min-w-0 flex-1 text-sm text-gray-300">
                <span className="font-medium text-white">
                  {entry.actor.name}
                </span>{" "}
                {describe(entry)}{" "}
                <span
                  className="text-[11px] text-gray-500"
                  title={new Date(entry.createdAt).toLocaleString()}
                >
                  · {timeAgo(entry.createdAt)}
                </span>
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
