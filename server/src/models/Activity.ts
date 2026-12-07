import { model, Schema } from "mongoose";
import { ActivityType, IActivity } from "../types";

export const ACTIVITY_TYPES: ActivityType[] = [
  "created",
  "moved",
  "assigned",
  "unassigned",
  "priority",
];

const activitySchema = new Schema<IActivity>(
  {
    task: { type: Schema.Types.ObjectId, ref: "Task", required: true },
    project: { type: Schema.Types.ObjectId, ref: "Project", required: true },
    actor: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: ACTIVITY_TYPES, required: true },
    from: { type: String, default: null },
    to: { type: String, default: null },
  },
  { timestamps: true },
);

activitySchema.index({ task: 1, createdAt: -1 });

export const Activity = model<IActivity>("Activity", activitySchema);
