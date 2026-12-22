import { Request, Response } from "express";
import { Notification } from "../models/Notification";

export const getNotifications = async (
  req: Request,
  res: Response,
): Promise<any> => {
  try {
    const notifications = await Notification.find({ recipient: req.user!.id })
      .sort({ createdAt: -1 })
      .limit(30)
      .populate("actor", "name email")
      .populate("project", "name key")
      .populate("task", "key title");
    const unreadCount = await Notification.countDocuments({
      recipient: req.user!.id,
      readAt: null,
    });
    return res.json({ success: true, notifications, unreadCount });
  } catch (error) {
    console.error("getNotifications error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export const markAllRead = async (
  req: Request,
  res: Response,
): Promise<any> => {
  try {
    await Notification.updateMany(
      { recipient: req.user!.id, readAt: null },
      { $set: { readAt: new Date() } },
    );
    return res.json({ success: true });
  } catch (error) {
    console.error("markAllRead error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};
