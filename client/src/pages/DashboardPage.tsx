import { useEffect, useState } from "react";
import CreateProjectModal from "../components/dashboard/CreateProjectModal";
import KanbanBoard from "../components/dashboard/KanbanBoard";
import { useActiveProject, useProjectStore } from "../store/projectStore";
import Sidebar from "../components/layout/Sidebar";
import { useTaskStore } from "../store/taskStore";
import {
  TaskStatus,
  type CreateTaskInput,
  type ProjectMember,
  type UpdateProjectInput,
  type UpdateTaskInput,
  type ProjectScore,
  type AppNotification,
} from "../types";
import CreateTaskModal from "../components/dashboard/CreateTaskModal";
import { useAuthStore } from "../store/authStore";
import MembersModal from "../components/dashboard/MembersModal";
import { useBoardSocket } from "../hooks/useBoardSocket";
import TaskDetailsModal from "../components/dashboard/TaskDetailsModal";
import ProjectSettingsModal from "../components/dashboard/ProjectSettingsModal";
import NotificationBell from "../components/dashboard/NotificationBell";
import {
  EMPTY_FILTERS,
  filterTasks,
  hasActiveFilters,
  type TaskFilters,
} from "../utils/filterTasks";
import FilterBar from "../components/dashboard/FilterBar";
import AmbagScorePanel from "../components/dashboard/AmbagScorePanel";
import { projectService } from "../services/projectService";
import { usePresenceStore } from "../store/presenceStore";
import { downloadCsv, tasksToCsv } from "../utils/exportCsv";

export default function DashboardPage() {
  const {
    projects,
    loading,
    error,
    fetchProjects,
    createProject,
    addMember,
    updateProject,
    deleteProject,
    removeMember,
    transferOwnership,
    setActiveProject,
  } = useProjectStore();
  const activeProject = useActiveProject();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const {
    tasks,
    error: tasksError,
    fetchTasks,
    createTask,
    assignTask,
    moveTask,
    updateTask,
    deleteTask,
  } = useTaskStore();
  const presenceUsers = usePresenceStore((s) => s.users);
  const presenceProjectId = usePresenceStore((s) => s.projectId);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const selectedTask = tasks.find((t) => t._id === selectedTaskId) ?? null;
  const activeProjectId = activeProject?._id;
  const onlineUsers =
    presenceProjectId === (activeProjectId ?? null) ? presenceUsers : [];
  useBoardSocket(activeProjectId);
  const [addTaskStatus, setAddTaskStatus] = useState<TaskStatus | null>(null);
  const { user } = useAuthStore();
  const [membersProjectId, setMembersProjectId] = useState<string | null>(null);
  const [settingsProjectId, setSettingsProjectId] = useState<string | null>(
    null,
  );
  const [filterState, setFilterState] = useState<{
    projectId: string | null;
    filters: TaskFilters;
  }>({ projectId: null, filters: EMPTY_FILTERS });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [scoreState, setScoreState] = useState<{
    projectId: string | null;
    score: ProjectScore | null;
  }>({ projectId: null, score: null });

  const score =
    scoreState.projectId === (activeProjectId ?? null)
      ? scoreState.score
      : null;

  const filters =
    filterState.projectId === (activeProjectId ?? null)
      ? filterState.filters
      : EMPTY_FILTERS;

  const setFilters = (next: TaskFilters) =>
    setFilterState({ projectId: activeProjectId ?? null, filters: next });

  const visibleTasks = filterTasks(tasks, filters);
  const allLabels = [...new Set(tasks.flatMap((t) => t.labels ?? []))].sort();

  const membersProject =
    projects.find((p) => p._id === membersProjectId) ?? null;
  const settingsProject =
    projects.find((p) => p._id === settingsProjectId) ?? null;

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  useEffect(() => {
    if (activeProjectId) fetchTasks(activeProjectId);
  }, [activeProjectId, fetchTasks]);

  useEffect(() => {
    if (!activeProjectId) return;
    let cancelled = false;
    projectService
      .getScore(activeProjectId)
      .then((data) => {
        if (!cancelled)
          setScoreState({ projectId: activeProjectId, score: data });
      })
      .catch(() => {
        if (!cancelled)
          setScoreState({ projectId: activeProjectId, score: null });
      });
  }, [activeProjectId, tasks]);

  useEffect(() => {
    const anyModalOpen =
      isModalOpen ||
      addTaskStatus !== null ||
      selectedTaskId !== null ||
      membersProjectId !== null ||
      settingsProjectId !== null;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsModalOpen(false);
        setAddTaskStatus(null);
        setSelectedTaskId(null);
        setMembersProjectId(null);
        setSettingsProjectId(null);
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        target.isContentEditable
      ) {
        return;
      }
      if (anyModalOpen) return;

      if (e.key === "n" && activeProject) {
        e.preventDefault();
        setAddTaskStatus(TaskStatus.Todo);
      } else if (e.key === "/") {
        e.preventDefault();
        document.getElementById("task-search")?.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    activeProject,
    isModalOpen,
    addTaskStatus,
    selectedTaskId,
    membersProjectId,
    settingsProjectId,
  ]);

  const openModal = () => setIsModalOpen(true);

  const handleCreateTask = async (data: CreateTaskInput) => {
    if (!activeProject) return;
    await createTask(activeProject._id, data);
  };

  const handleExportCsv = () => {
    if (!activeProject) return;
    downloadCsv(
      `${activeProject.key.toLowerCase()}-tasks.csv`,
      tasksToCsv(tasks),
    );
  };

  const isOwner = !!activeProject && activeProject.owner.email === user?.email;

  const handleInvite = async (email: string) => {
    if (!activeProject) return;
    await addMember(activeProject._id, email);
  };

  const handleRemoveMember = async (
    member: ProjectMember,
    leaving: boolean,
  ) => {
    if (!membersProject) return;
    await removeMember(membersProject._id, member._id, leaving);
  };

  const handleSelectNotification = (n: AppNotification) => {
    setActiveProject(n.project._id);
    setSelectedTaskId(n.task._id);
  };

  const handleTransferOwnership = async (member: ProjectMember) => {
    if (!membersProject) return;
    await transferOwnership(membersProject._id, member._id);
  };

  const handleSaveProject = async (data: UpdateProjectInput) => {
    if (!settingsProject) return;
    await updateProject(settingsProject._id, data);
  };

  const handleDeleteProject = async () => {
    if (!settingsProject) return;
    await deleteProject(settingsProject._id);
  };

  const handleSaveTask = async (data: UpdateTaskInput) => {
    if (!selectedTask) return;
    await updateTask(selectedTask._id, data);
  };

  const handleDeleteTask = async () => {
    if (!selectedTask) return;
    await deleteTask(selectedTask._id);
  };

  const handleMoveSelectedTask = async (status: TaskStatus) => {
    if (!selectedTask) return;
    await moveTask(selectedTask._id, status, 1000000);
  };

  return (
    <div className="flex h-dvh overflow-hidden bg-gray-950 text-white">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <Sidebar
        onNewProject={openModal}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <main className="flex-1 flex flex-col overflow-y-auto">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-800 bg-gray-900/50 px-4 py-3 md:px-8 md:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="rounded-lg border border-gray-700 px-3 py-2 text-gray-300 md:hidden"
            >
              ☰
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-lg font-bold tracking-tight md:text-xl">
                  {activeProject ? activeProject.name : "Workspace Dashboard"}
                </h1>
                {activeProject?.archivedAt && (
                  <span className="shrink-0 rounded bg-gray-800 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-gray-400">
                    Archived
                  </span>
                )}
              </div>
              {activeProject?.description && (
                <p className="mt-0.5 hidden line-clamp-1 text-xs text-gray-400 sm:block">
                  {activeProject.description}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 md:gap-3">
            {activeProject && (
              <>
                {onlineUsers.length > 0 && (
                  <div
                    className="flex items-center gap-2"
                    title={`Online now: ${onlineUsers.map((u) => u.name).join(", ")}`}
                  >
                    <div className="hidden -space-x-2 sm:flex">
                      {onlineUsers.slice(0, 3).map((u) => (
                        <span
                          key={u._id}
                          className="relative flex h-6 w-6 items-center justify-center rounded-full border-2 border-gray-900 bg-emerald-600/30 text-[10px] font-semibold uppercase text-emerald-300"
                        >
                          {u.name.charAt(0)}
                          <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full border border-gray-900 bg-emerald-400" />
                        </span>
                      ))}
                    </div>
                    <span className="hidden text-xs text-gray-400 md:inline">
                      {onlineUsers.length} online
                    </span>
                  </div>
                )}

                <NotificationBell onSelect={handleSelectNotification} />

                <button
                  onClick={handleExportCsv}
                  disabled={tasks.length === 0}
                  className="rounded-lg border border-gray-700 px-3 py-2 text-sm text-gray-300 transition-colors hover:bg-gray-800 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Export CSV
                </button>

                <button
                  onClick={() => setMembersProjectId(activeProject._id)}
                  className="flex items-center gap-2 rounded-lg border border-gray-700 px-3 py-2 text-sm text-gray-300 transition-colors hover:bg-gray-800 cursor-pointer"
                >
                  <div className="hidden -space-x-2 sm:flex">
                    {activeProject.members.slice(0, 3).map((m) => (
                      <span
                        key={m._id}
                        title={`${m.name} (${m.email})`}
                        className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-gray-900 bg-blue-600/30 text-[10px] font-semibold uppercase text-blue-300"
                      >
                        {m.name.charAt(0)}
                      </span>
                    ))}
                  </div>
                  Members ({activeProject.members.length})
                </button>

                {isOwner && (
                  <button
                    onClick={() => setSettingsProjectId(activeProject._id)}
                    className="rounded-lg border border-gray-700 px-3 py-2 text-sm text-gray-300 transition-colors hover:bg-gray-800 cursor-pointer"
                  >
                    Settings
                  </button>
                )}
              </>
            )}

            <button
              onClick={openModal}
              className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white shadow-lg shadow-blue-600/20 transition-colors hover:bg-blue-500 cursor-pointer md:px-4"
            >
              <span className="hidden sm:inline">+ New Project</span>
              <span className="sm:hidden">+ New</span>
            </button>
          </div>
        </header>

        <div className="flex-1 p-4 md:p-8">
          {error ? (
            <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-400">
              {error}
            </p>
          ) : loading && projects.length === 0 ? (
            <p className="text-sm text-gray-500">Loading projects...</p>
          ) : activeProject ? (
            <>
              {tasksError && (
                <p className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-400">
                  {tasksError}
                </p>
              )}
              <FilterBar
                filters={filters}
                members={activeProject.members}
                shownCount={visibleTasks.length}
                totalCount={tasks.length}
                onChange={setFilters}
                labels={allLabels}
              />

              <AmbagScorePanel score={score} />

              <KanbanBoard
                tasks={visibleTasks}
                members={activeProject.members}
                onAddTask={setAddTaskStatus}
                onAssign={assignTask}
                onMoveTask={moveTask}
                onOpenTask={setSelectedTaskId}
                filtersActive={hasActiveFilters(filters)}
              />
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-gray-800 p-12 text-center max-w-md mx-auto my-12">
              <h3 className="text-lg font-semibold text-gray-300">
                {projects.length > 0
                  ? "All Projects Archived"
                  : "No Projects Found"}
              </h3>
              <p className="text-sm text-gray-500 mt-1 mb-6">
                {projects.length > 0
                  ? "Everything is archived. Open a project from the Archived section to view it, or restore it from its Settings"
                  : "Create your first project board to start tracking tasks with drag-and-drop"}
              </p>
              <button
                onClick={openModal}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 transition-colors cursor-pointer"
              >
                Create Project
              </button>
            </div>
          )}
        </div>
      </main>

      <CreateProjectModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreate={createProject}
      />

      <CreateTaskModal
        status={addTaskStatus}
        members={activeProject?.members ?? []}
        onClose={() => setAddTaskStatus(null)}
        onCreate={handleCreateTask}
      />

      <MembersModal
        isOpen={membersProject !== null}
        onClose={() => setMembersProjectId(null)}
        project={activeProject}
        canInvite={isOwner}
        currentUserEmail={user?.email}
        onInvite={handleInvite}
        onRemove={handleRemoveMember}
        onTransfer={handleTransferOwnership}
      />

      <ProjectSettingsModal
        project={settingsProject}
        onClose={() => setSettingsProjectId(null)}
        onSave={handleSaveProject}
        onDelete={handleDeleteProject}
      />

      <TaskDetailsModal
        task={selectedTask}
        members={activeProject?.members ?? []}
        currentUserEmail={user?.email}
        isOwner={isOwner}
        onClose={() => setSelectedTaskId(null)}
        onSave={handleSaveTask}
        onDelete={handleDeleteTask}
        onMove={handleMoveSelectedTask}
      />
    </div>
  );
}
