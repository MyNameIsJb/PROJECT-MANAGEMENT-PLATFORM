import { Request, Response } from "express";
import mongoose from "mongoose";
import { Task, TASK_PRIORITIES, TASK_STATUSES } from "../models/Task";
import { Project } from "../models/Project";
import { emitToBoard } from "../socket";
import { Comment } from "../models/Comment";
import { Activity } from "../models/Activity";
import type { ActivityType } from "../types";

export const withCommentCounts = async (tasks: any[]): Promise<any[]> => {
  if (tasks.length === 0) return tasks;

  const counts = await Comment.aggregate([
    {
      $match: {
        project: new mongoose.Types.ObjectId(String(tasks[0].project)),
      },
    },
    { $group: { _id: "$task", count: { $sum: 1 } } },
  ]);

  const byTask = new Map(counts.map((c: any) => [String(c._id), c.count]));

  return tasks.map((task) => {
    const plain = typeof task.toObject === "function" ? task.toObject() : task;
    return { ...plain, commentCount: byTask.get(String(task._id)) ?? 0 };
  });
};

export const logActivity = async (entry: {
  task: mongoose.Types.ObjectId | string;
  project: mongoose.Types.ObjectId | string;
  actor: string;
  type: ActivityType;
  from?: string | null;
  to?: string | null;
}): Promise<void> => {
  try {
    await Activity.create(entry);
  } catch (error) {
    console.error("logActivity error:", error);
  }
};

export const broadcastTasks = async (
  projectId: mongoose.Types.ObjectId | string,
) => {
  const tasks = await Task.find({ project: projectId })
    .sort({ position: 1 })
    .populate("assignee", "name email")
    .populate("completedBy", "name email");

  const withCounts = await withCommentCounts(tasks);

  emitToBoard(String(projectId), "tasks_updated", {
    projectId: String(projectId),
    tasks: withCounts,
  });
};

const parseDueDate = (value: unknown): Date | null | undefined => {
  if (value === null || value === "") return null;
  if (typeof value !== "string") return undefined;
  const date = new Date(value);
  return isNaN(date.getTime()) ? undefined : date;
};

const normalizeLabels = (value: unknown): string[] | null => {
  if (!Array.isArray(value)) return null;
  const labels = [
    ...new Set(
      value
        .filter((v): v is string => typeof v === "string")
        .map((v) => v.trim().toLowerCase())
        .filter(Boolean),
    ),
  ];
  if (labels.length > 5) return null;
  if (labels.some((l) => l.length > 24)) return null;
  return labels;
};

export const createTask = async (req: Request, res: Response): Promise<any> => {
  try {
    const { id } = req.params;
    const { title, description, status, priority, assignee, dueDate, labels } =
      req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid project id" });
    }
    if (!title || !title.trim()) {
      return res
        .status(400)
        .json({ success: false, message: "Title is required" });
    }
    if (status && !TASK_STATUSES.includes(status)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid status" });
    }
    if (priority && !TASK_PRIORITIES.includes(priority)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid priority" });
    }

    const cleanLabels = labels === undefined ? [] : normalizeLabels(labels);
    if (cleanLabels === null) {
      return res.status(400).json({
        success: false,
        message: "Labels must be up to 5 strings of 24 characters or less",
      });
    }

    const due = dueDate === undefined ? null : parseDueDate(dueDate);

    const found = await Project.findOne({ _id: id, members: req.user!.id });
    if (!found) {
      return res
        .status(404)
        .json({ success: false, message: "Project not found" });
    }

    if (assignee) {
      if (!mongoose.isValidObjectId(assignee)) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid assignee id" });
      }
      if (!found.members.some((m) => m.equals(assignee))) {
        return res.status(400).json({
          success: false,
          message: "Assignee must be a project member",
        });
      }
    }

    const project = await Project.findByIdAndUpdate(
      id,
      { $inc: { issueCounter: 1 } },
      { returnDocument: "after" },
    );
    if (!project) {
      return res
        .status(404)
        .json({ success: false, message: "Project not found" });
    }

    const column = status || "todo";
    const last = await Task.findOne({ project: project._id, status: column })
      .sort({ position: -1 })
      .select("position");

    const task = await Task.create({
      project: project._id,
      number: project.issueCounter,
      key: `${project.key}-${project.issueCounter}`,
      title,
      description,
      status: column,
      priority,
      labels: cleanLabels,
      assignee: assignee || null,
      dueDate: due,
      reporter: req.user!.id,
      position: last ? last.position + 1 : 0,
      completedAt: column === "done" ? new Date() : null,
      completedBy: column === "done" ? req.user!.id : null,
    });

    await logActivity({
      task: task._id,
      project: project._id,
      actor: req.user!.id,
      type: "created",
    });

    broadcastTasks(project._id).catch(console.error);

    return res.status(201).json({ success: true, task });
  } catch (error) {
    console.error("createTask error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export const getTasks = async (req: Request, res: Response): Promise<any> => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid project id" });
    }

    const project = await Project.findOne({ _id: id, members: req.user!.id });

    if (!project) {
      return res
        .status(404)
        .json({ success: false, message: "Project not found" });
    }

    const tasks = await Task.find({ project: id })
      .sort({ position: 1 })
      .populate("assignee", "name email")
      .populate("completedBy", "name email");

    return res.json({
      success: true,
      count: tasks.length,
      tasks: await withCommentCounts(tasks),
    });
  } catch (error) {
    console.error("getTasks error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export const getTaskActivity = async (
  req: Request,
  res: Response,
): Promise<any> => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid task id" });
    }
    const task = await Task.findById(id);
    if (!task) {
      return res
        .status(404)
        .json({ success: false, message: "Task not found" });
    }
    const project = await Project.findOne({
      _id: task.project,
      members: req.user!.id,
    });
    if (!project) {
      return res
        .status(404)
        .json({ success: false, message: "Task not found" });
    }
    const activity = await Activity.find({ task: id })
      .sort({ createdAt: -1 })
      .populate("actor", "name email");
    return res.json({ success: true, activity });
  } catch (error) {
    console.error("getTaskActivity error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export const updateTask = async (req: Request, res: Response): Promise<any> => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid task id" });
    }

    const task = await Task.findById(id);
    if (!task) {
      return res
        .status(404)
        .json({ success: false, message: "Task not found" });
    }

    const project = await Project.findOne({
      _id: task.project,
      members: req.user!.id,
    });
    if (!project) {
      return res
        .status(404)
        .json({ success: false, message: "Task not found" });
    }

    const oldPriority = task.priority;
    const oldAssignee = task.assignee ? String(task.assignee) : null;

    const { title, description, priority, assignee } = req.body;

    if (title !== undefined) {
      if (typeof title !== "string" || !title.trim()) {
        return res
          .status(400)
          .json({ success: false, message: "Title cannot be empty" });
      }
      task.title = title.trim();
    }

    if (description !== undefined) {
      task.description = String(description).trim() || undefined;
    }

    if (priority !== undefined) {
      if (!TASK_PRIORITIES.includes(priority)) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid priority" });
      }
      task.priority = priority;
    }

    if ("assignee" in req.body) {
      if (!assignee) {
        task.assignee = null;
      } else {
        if (!mongoose.isValidObjectId(assignee)) {
          return res
            .status(400)
            .json({ success: false, message: "Invalid assignee id" });
        }
        if (!project.members.some((m) => m.equals(assignee))) {
          return res.status(400).json({
            success: false,
            message: "Assignee must be a project member",
          });
        }
        task.assignee = assignee;
      }
    }

    if ("dueDate" in req.body) {
      const due = parseDueDate(req.body.dueDate);
      if (due === undefined) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid due date" });
      }
      task.dueDate = due;
    }

    if ("labels" in req.body) {
      const cleanLabels = normalizeLabels(req.body.labels);
      if (cleanLabels === null) {
        return res.status(400).json({
          success: false,
          message: "Labels must be up to 5 strings of 24 characters or less",
        });
      }
      task.labels = cleanLabels;
    }

    await task.save();
    if (priority !== undefined && task.priority !== oldPriority) {
      await logActivity({
        task: task._id,
        project: task.project,
        actor: req.user!.id,
        type: "priority",
        from: oldPriority,
        to: task.priority,
      });
    }

    if ("assignee" in req.body) {
      const newAssignee = task.assignee ? String(task.assignee) : null;
      if (newAssignee !== oldAssignee) {
        await logActivity({
          task: task._id,
          project: task.project,
          actor: req.user!.id,
          type: newAssignee ? "assigned" : "unassigned",
          from: oldAssignee,
          to: newAssignee,
        });
      }
    }
    await task.populate("assignee", "name email");
    await task.populate("completedBy", "name email");

    broadcastTasks(task.project).catch(console.error);

    const [taskWithCount] = await withCommentCounts([task]);
    return res.json({ success: true, task: taskWithCount });
  } catch (error) {
    console.error("updateTask error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export const moveTask = async (req: Request, res: Response): Promise<any> => {
  try {
    const { id } = req.params;
    const { status, position } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid task id" });
    }
    if (!TASK_STATUSES.includes(status)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid status" });
    }

    if (!Number.isInteger(position) || position < 0) {
      return res
        .status(400)
        .json({ success: false, message: "Position must be a whole number" });
    }

    const task = await Task.findById(id);
    if (!task) {
      return res
        .status(404)
        .json({ success: false, message: "Task not found" });
    }

    const fromStatus = task.status;

    const destination = await Task.find({
      project: task.project,
      status,
      _id: { $ne: task._id },
    })
      .sort({ position: 1 })
      .select("_id");

    const orderedIds = destination.map((t) => t._id);
    orderedIds.splice(Math.min(position, orderedIds.length), 0, task._id);

    const ops: any[] = orderedIds.map((taskId, index) => {
      const set: Record<string, unknown> = { status, position: index };

      if (taskId.equals(task._id)) {
        if (status === "done" && fromStatus !== "done") {
          set.completedAt = new Date();
          set.completedBy = req.user!.id;
        } else if (status !== "done" && fromStatus === "done") {
          set.completedAt = null;
          set.completedBy = null;
        }
      }

      return {
        updateOne: {
          filter: { _id: taskId },
          update: { $set: set },
        },
      };
    });

    if (fromStatus !== status) {
      const source = await Task.find({
        project: task.project,
        status: fromStatus,
        _id: { $ne: task._id },
      })
        .sort({ position: 1 })
        .select("_id");

      source.forEach((t, index) => {
        ops.push({
          updateOne: {
            filter: { _id: t.id },
            update: { $set: { position: index } },
          },
        });
      });
    }

    await Task.bulkWrite(ops);

    if (fromStatus !== status) {
      await logActivity({
        task: task._id,
        project: task.project,
        actor: req.user!.id,
        type: "moved",
        from: fromStatus,
        to: status,
      });
    }

    const tasks = await Task.find({ project: task.project })
      .sort({ position: 1 })
      .populate("assignee", "name email")
      .populate("completedBy", "name email");

    const withCounts = await withCommentCounts(tasks);

    emitToBoard(String(task.project), "tasks_updated", {
      projectId: String(task.project),
      tasks: withCounts,
    });

    return res.json({ success: true, tasks: withCounts });
  } catch (error) {
    console.error("moveTask error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export const deleteTask = async (req: Request, res: Response): Promise<any> => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid task id" });
    }

    const task = await Task.findById(id);
    if (!task) {
      return res
        .status(400)
        .json({ success: false, message: "Task not found" });
    }

    const project = await Project.findOne({
      _id: task.project,
      members: req.user!.id,
    });
    if (!project) {
      return res
        .status(404)
        .json({ success: false, message: "Task not found" });
    }

    const isOwner = project.owner.equals(req.user!.id);
    const isReporter = task.reporter.equals(req.user!.id);
    if (!isOwner && !isReporter) {
      return res.status(403).json({
        success: false,
        message:
          "Only the project owner or the task creator can delete this task",
      });
    }

    await task.deleteOne();
    await Comment.deleteMany({ task: task._id });
    await Activity.deleteMany({ task: task._id });

    const remaining = await Task.find({
      project: task.project,
      status: task.status,
    })
      .sort({ position: 1 })
      .select("_id");

    if (remaining.length > 0) {
      await Task.bulkWrite(
        remaining.map((t, index) => ({
          updateOne: {
            filter: { _id: t._id },
            update: { $set: { position: index } },
          },
        })),
      );
    }

    const tasks = await Task.find({ project: task.project })
      .sort({ position: 1 })
      .populate("assignee", "name email")
      .populate("completedBy", "name email");

    const withCounts = await withCommentCounts(tasks);

    emitToBoard(String(task.project), "task_updated", {
      projectId: String(task.project),
      tasks: withCounts,
    });

    return res.json({ success: true, tasks: withCounts });
  } catch (error) {
    console.error("deleteTask error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};
