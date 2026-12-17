import { useNavigate } from "@tanstack/react-router";
import { useAuthStore } from "../../store/authStore";
import { useActiveProject, useProjectStore } from "../../store/projectStore";
import { useTaskStore } from "../../store/taskStore";
import { APP_INITIALS, APP_NAME } from "../../config/brand";
import { useState } from "react";
import { Moon, Sun } from "lucide-react";

interface SidebarProps {
  onNewProject: () => void;
  open: boolean;
  onClose: () => void;
}

export default function Sidebar({ onNewProject, open, onClose }: SidebarProps) {
  const { user, logout } = useAuthStore();
  const { projects, loading, setActiveProject, reset } = useProjectStore();
  const activeProject = useActiveProject();
  const activeProjects = projects.filter((p) => !p.archivedAt);
  const archivedProjects = projects.filter((p) => p.archivedAt);
  const navigate = useNavigate();
  const [theme, setTheme] = useState<"dark" | "light">(() =>
    document.documentElement.dataset.theme === "light" ? "light" : "dark",
  );

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    if (next === "light") {
      document.documentElement.dataset.theme = "light";
      localStorage.setItem("ambag-theme", "light");
    } else {
      delete document.documentElement.dataset.theme;
      localStorage.removeItem("ambag-theme");
    }
  };

  const handleLogout = () => {
    reset();
    useTaskStore.getState().reset();
    logout();
    navigate({ to: "/login" });
  };

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
    : "US";

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col justify-between border-r border-gray-800 bg-gray-900 p-4 transition-transform duration-200 md:static md:translate-x-0 ${
        open ? "translate-x-0" : "-translate-x-full"
      }`}
    >
      <div className="space-y-6">
        <div
          onClick={() => navigate({ to: "/" })}
          className="flex items-center gap-2 px-2 cursor-pointer select-none hover:opacity-90 transition-opacity"
        >
          <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center font-bold text-white shadow-md shadow-blue-600/30">
            {APP_INITIALS}
          </div>
          <span className="font-extrabold tracking-tight text-lg bg-gradient-to-r from-blue-400 to-indigo-500 bg-clip-text text-transparent">
            {APP_NAME} PM
          </span>
        </div>

        <div>
          <div className="flex items-center justify-between px-2 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider text-gray-400">
              Projects
            </span>
            <button
              onClick={() => {
                onClose();
                onNewProject();
              }}
              className="text-xs text-blue-400 hover:text-blue-300 transition-colors cursor-pointer"
            >
              + New
            </button>
          </div>

          <nav className="space-y-1">
            {loading && projects.length === 0 ? (
              <p className="px-2 text-xs text-gray-500 italic">Loading...</p>
            ) : activeProjects.length === 0 ? (
              <p className="px-2 text-xs text-gray-500 italic">
                No active projects
              </p>
            ) : (
              activeProjects.map((p) => (
                <button
                  key={p._id}
                  onClick={() => {
                    setActiveProject(p._id);
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                    activeProject?._id === p._id
                      ? "bg-blue-600/10 text-blue-400 border border-blue-500/20"
                      : "text-gray-400 hover:bg-gray-800 hover:text-white"
                  }`}
                >
                  <span className="truncate">{p.name}</span>
                  <span className="text-[10px] font-mono bg-gray-800 px-1.5 py-0.5 rounded text-gray-400">
                    {p.key}
                  </span>
                </button>
              ))
            )}
          </nav>

          {archivedProjects.length > 0 && (
            <div className="mt-6">
              <span className="px-2 text-xs font-medium uppercase tracking-wider text-gray-500">
                Archived
              </span>
              <nav className="mt-2 space-y-1">
                {archivedProjects.map((p) => (
                  <button
                    key={p._id}
                    onClick={() => {
                      setActiveProject(p._id);
                      onClose();
                    }}
                    title="Archived — open to view or restore from Setting"
                    className={`w-full flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                      activeProject?._id === p._id
                        ? "bg-blue-600/10 text-blue-400 border border-blue-500/20"
                        : "text-gray-500 hover:bg-gray-800 hover:text-gray-300"
                    }`}
                  >
                    <span className="truncate">{p.name}</span>
                    <span className="text-[10px] font-mono bg-gray-800 px-1.5 py-0.5 rounded text-gray-500">
                      {p.key}
                    </span>
                  </button>
                ))}
              </nav>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-3">
        <button
          onClick={toggleTheme}
          title={
            theme === "light" ? "Switch to dark mode" : "Switch to light mode"
          }
          aria-label={
            theme === "light" ? "Switch to dark mode" : "Switch to light mode"
          }
          className="flex w-full items-center justify-center rounded-lg border border-gray-700 px-3 py-2 text-gray-300 transition-colors hover:bg-gray-800 cursor-pointer"
        >
          {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
        </button>
        <div className="border-t border-gray-800 pt-4 flex items-center justify-between gap-2 px-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 shrink-0 rounded-full bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-xs font-semibold text-blue-400 uppercase">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-medium text-xs text-white truncate">
                {user?.name}
              </p>
              <p className="text-[11px] text-gray-400 truncate">
                {user?.email}
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="shrink-0 text-xs text-red-400 hover:text-red-300 font-medium transition-colors px-1 cursor-pointer"
          >
            Logout
          </button>
        </div>
      </div>
    </aside>
  );
}
