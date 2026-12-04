import type { ProjectScore } from "../../types";
import { formatDueDate } from "../../utils/dates";

interface AmbagScorePanelProps {
  score: ProjectScore | null;
}

export default function AmbagScorePanel({ score }: AmbagScorePanelProps) {
  if (!score || score.doneCount === 0) {
    return (
      <section className="mb-6 rounded-xl border border-gray-800 bg-gray-900/50 p-4">
        <h2 className="text-sm font-semibold text-white">Ambag Score</h2>
        <p className="mt-1 text-sm text-gray-500">
          No completed tasks yet - move a task to Done and it will show up here.
        </p>
      </section>
    );
  }

  return (
    <section className="mb-6 rounded-xl border border-gray-800 bg-gray-900/50 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-white">Ambag Score</h2>
        <span className="text-xs text-gray-400">{score.doneCount}</span>
      </div>

      <ol className="mb-4 space-y-2">
        {score.leaderboard.map((row, index) => (
          <li
            key={row.userId}
            className="flex items-center justify-between text-sm"
          >
            <span className="text-gray-200">
              {index + 1}. {row.name}{" "}
              <span className="text-gray-500">· {row.points} pts</span>
            </span>
          </li>
        ))}
      </ol>

      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
        Contributions
      </h3>
      <ul className="space-y-1.5">
        {score.doneTasks.map((task) => (
          <li
            key={task.key}
            className="flex items-center justify-between gap-3 text-sm"
          >
            <span className="min-w-0 truncate text-gray-300">
              <span className="text-gray-500">{task.key}</span> {task.title}
            </span>
            <span className="shrink-0 text-xs text-gray-400">
              {task.completedBy?.name ?? "Unknown"} · +{task.points}
              {task.completedAt ? ` · ${formatDueDate(task.completedAt)}` : ""}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
