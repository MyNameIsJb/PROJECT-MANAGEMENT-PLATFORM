import { Router } from "express";
import { protect } from "../middleware/authMiddleware";
import {
  addMember,
  createProject,
  deleteProject,
  getProjectById,
  getProjects,
  getProjectScore,
  removeMember,
  updateProject,
  transferOwnership,
} from "../controllers/projectController";
import { createTask, getTasks } from "../controllers/taskController";

const router = Router();

router.use(protect);

router.route("/").get(getProjects).post(createProject);
router
  .route("/:id")
  .get(getProjectById)
  .patch(updateProject)
  .delete(deleteProject);
router.route("/:id/tasks").get(getTasks).post(createTask);
router.get("/:id/score", getProjectScore);

router.post("/:id/members", addMember);
router.delete("/:id/members/:userId", removeMember);
router.post("/:id/transfer", transferOwnership);

export default router;
