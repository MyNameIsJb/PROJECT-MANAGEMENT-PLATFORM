import { Document, Types } from "mongoose";

export interface IUser extends Document {
  _id: Types.ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  avatar?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthUser {
  id: string;
  email: string;
}

export interface IProject extends Document {
  name: string;
  key: string;
  description?: string;
  owner: Types.ObjectId;
  members: Types.ObjectId[];
  issueCounter: number;
  createdAt: Date;
  updatedAt: Date;
  archivedAt?: Date | null;
}

export type TaskStatus = "todo" | "in_progress" | "done";
export type TaskPriority = "low" | "medium" | "high";

export interface ITask extends Document {
  project: Types.ObjectId;
  number: number;
  key: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignee?: Types.ObjectId | null;
  reporter: Types.ObjectId;
  position: number;
  dueDate?: Date | null;
  completedAt?: Date | null;
  completedBy?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
  labels: string[];
}

export interface IComment extends Document {
  task: Types.ObjectId;
  project: Types.ObjectId;
  author: Types.ObjectId;
  text: string;
  createdAt: Date;
  updatedAt: Date;
}

export type ActivityType =
  | "created"
  | "moved"
  | "assigned"
  | "unassigned"
  | "priority";

export interface IActivity extends Document {
  task: Types.ObjectId;
  project: Types.ObjectId;
  actor: Types.ObjectId;
  type: ActivityType;
  from?: string | null;
  to?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface INotification extends Document {
  recipient: Types.ObjectId;
  actor: Types.ObjectId;
  type: "mention";
  project: Types.ObjectId;
  task: Types.ObjectId;
  comment: Types.ObjectId;
  readAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
