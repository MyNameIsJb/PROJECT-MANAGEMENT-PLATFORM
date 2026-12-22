export const TaskStatus = {
  Todo: "todo",
  InProgress: "in_progress",
  Done: "done",
} as const;
export type TaskStatus = (typeof TaskStatus)[keyof typeof TaskStatus];

export const TaskPriority = {
  Low: "low",
  Medium: "medium",
  High: "high",
} as const;
export type TaskPriority = (typeof TaskPriority)[keyof typeof TaskPriority];

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

export interface Task {
  _id: string;
  project: string;
  key: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignee?: ProjectMember | null;
  dueDate?: string | null;
  position: number;
  createdAt: string;
  completedAt?: string | null;
  completedBy?: ProjectMember | null;
  commentCount?: number;
  labels?: string[];
}

export interface Project {
  _id: string;
  name: string;
  key: string;
  description?: string;
  owner: ProjectMember;
  members: ProjectMember[];
  createdAt: string;
  updatedAt: string;
  archivedAt?: string | null;
}

export interface CreateProjectInput {
  name: string;
  key: string;
  description?: string;
}

export interface CreateTaskInput {
  title: string;
  description?: string;
  priority?: TaskPriority;
  status?: TaskStatus;
  assignee?: string;
  dueDate?: string;
  labels?: string[];
}

export interface ProjectMember {
  _id: string;
  name: string;
  email: string;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  priority?: TaskPriority;
  assignee?: string | null;
  dueDate?: string | null;
  labels?: string[];
}

export interface UpdateProjectInput {
  name?: string;
  description?: string;
  archived?: boolean;
}

export interface TaskComment {
  _id: string;
  task: string;
  author: ProjectMember;
  text: string;
  createdAt: string;
}

export type ActivityType =
  "created" | "moved" | "assigned" | "unassigned" | "priority";

export interface TaskActivity {
  _id: string;
  task: string;
  actor: ProjectMember;
  type: ActivityType;
  from?: string | null;
  to?: string | null;
  createdAt: string;
}

export interface ScoreRow {
  userId: string;
  name: string;
  email: string;
  points: number;
  doneCount: number;
}

export interface ScoreTask {
  key: string;
  title: string;
  priority: TaskPriority;
  points: number;
  completedAt: string | null;
  completedBy: { name: string; email: string } | null;
}

export interface ProjectScore {
  leaderboard: ScoreRow[];
  doneTasks: ScoreTask[];
  doneCount: number;
}

export interface AppNotification {
  _id: string;
  type: "mention";
  actor: ProjectMember;
  project: { _id: string; name: string; key: string };
  task: { _id: string; key: string; title: string };
  readAt?: string | null;
  createdAt: string;
}
