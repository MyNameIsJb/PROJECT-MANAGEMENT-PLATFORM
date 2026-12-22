import { useEffect } from "react";
import { useTaskStore } from "../store/taskStore";
import { socket } from "../services/socket";
import type { Task, TaskComment, ProjectMember } from "../types";
import { useProjectStore } from "../store/projectStore";
import { useCommentStore } from "../store/commentStore";
import { usePresenceStore } from "../store/presenceStore";
import { useNotificationStore } from "../store/notificationStore";

export function useBoardSocket(projectId: string | undefined) {
  const applyRemoteTasks = useTaskStore((s) => s.applyRemoteTasks);
  const fetchProjects = useProjectStore((s) => s.fetchProjects);
  const applyRemoteComments = useCommentStore((s) => s.applyRemoteComments);
  const applyRemotePresence = usePresenceStore((s) => s.applyRemotePresence);
  const fetchNotifications = useNotificationStore((s) => s.fetchNotifications);

  useEffect(() => {
    const onError = (err: Error) => console.error("socket error:", err.message);
    socket.on("connect_error", onError);
    socket.connect();

    return () => {
      socket.off("connect_error", onError);
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!projectId) return;

    const join = () => socket.emit("join_board", projectId);
    if (socket.connected) join();
    socket.on("connect", join);

    return () => {
      socket.off("connect", join);
      socket.emit("leave_board", projectId);
    };
  }, [projectId]);

  useEffect(() => {
    const onUpdated = (payload: { projectId: string; tasks: Task[] }) => {
      applyRemoteTasks(payload.projectId, payload.tasks);
    };
    socket.on("tasks_updated", onUpdated);

    return () => {
      socket.off("task_updated", onUpdated);
    };
  }, [applyRemoteTasks]);

  useEffect(() => {
    const onPresence = (payload: {
      projectId: string;
      users: ProjectMember[];
    }) => {
      applyRemotePresence(payload.projectId, payload.users);
    };
    socket.on("presence_updated", onPresence);

    return () => {
      socket.off("presence_updated", onPresence);
    };
  }, [applyRemotePresence]);

  useEffect(() => {
    const refresh = () => {
      fetchProjects();
    };
    socket.on("project_updated", refresh);
    socket.on("project_removed", refresh);
    socket.on("member_removed", refresh);

    return () => {
      socket.off("project_updated", refresh);
      socket.off("project_removed", refresh);
      socket.off("member_removed", refresh);
    };
  }, [fetchProjects]);

  useEffect(() => {
    const onComments = (payload: {
      projectId: string;
      taskId: string;
      comments: TaskComment[];
    }) => {
      applyRemoteComments(payload.taskId, payload.comments);
    };
    socket.on("comments_updated", onComments);

    return () => {
      socket.off("comments_updated", onComments);
    };
  }, [applyRemoteComments]);

  useEffect(() => {
    const onNotification = () => {
      fetchNotifications();
    };
    socket.on("notification_created", onNotification);

    return () => {
      socket.off("notification_created", onNotification);
    };
  }, [fetchNotifications]);
}
