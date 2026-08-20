import { Router } from "express";
import {
  createSubTask,
  createTask,
  deleteAttachment,
  deleteSubTask,
  deleteTask,
  getTaskById,
  getTasks,
  updateSubTask,
  updateTask,
} from "../controllers/task.controllers.js";
import {
  validateProjectPermission,
  verifyJWT,
} from "../middlewares/auth.middleware.js";
import { AvailableUserRole, UserRolesEnum } from "../utils/constants.js";
import { validate } from "../middlewares/validator.middleware.js";
import {
  createSubTaskValidator,
  createTaskValidator,
  mongoIdPathVariableValidator,
  updateSubTaskValidator,
  updateTaskValidator,
} from "../validators/index.js";
import { upload } from "../middlewares/multer.middleware.js";

const router = Router();

router.use(verifyJWT);

router
  .route("/:projectId")
  .get(
    mongoIdPathVariableValidator("projectId"),
    validate,
    validateProjectPermission(AvailableUserRole),
    getTasks,
  )
  .post(
    upload.array("attachments", 10),
    mongoIdPathVariableValidator("projectId"),
    createTaskValidator(),
    validate,
    validateProjectPermission([
      UserRolesEnum.ADMIN,
      UserRolesEnum.PROJECT_ADMIN,
    ]),
    createTask,
  );

router
  .route("/:projectId/t/:taskId")
  .get(
    mongoIdPathVariableValidator("projectId"),
    mongoIdPathVariableValidator("taskId"),
    validate,
    validateProjectPermission(AvailableUserRole),
    getTaskById,
  )
  .put(
    upload.single("attachment"),
    mongoIdPathVariableValidator("projectId"),
    mongoIdPathVariableValidator("taskId"),
    updateTaskValidator(),
    validate,
    validateProjectPermission([
      UserRolesEnum.ADMIN,
      UserRolesEnum.PROJECT_ADMIN,
    ]),
    updateTask,
  )
  .delete(
    mongoIdPathVariableValidator("projectId"),
    mongoIdPathVariableValidator("taskId"),
    validate,
    validateProjectPermission([
      UserRolesEnum.ADMIN,
      UserRolesEnum.PROJECT_ADMIN,
    ]),
    deleteTask,
  );

// Attachment deletion route - permission check done in controller
router
  .route("/:projectId/t/:taskId/attachments/:attachmentId")
  .delete(
    mongoIdPathVariableValidator("projectId"),
    mongoIdPathVariableValidator("taskId"),
    mongoIdPathVariableValidator("attachmentId"),
    validate,
    validateProjectPermission(AvailableUserRole),
    deleteAttachment,
  );

router
  .route("/:projectId/t/:taskId/subtasks")
  .post(
    mongoIdPathVariableValidator("projectId"),
    mongoIdPathVariableValidator("taskId"),
    createSubTaskValidator(),
    validate,
    validateProjectPermission([
      UserRolesEnum.ADMIN,
      UserRolesEnum.PROJECT_ADMIN,
    ]),
    createSubTask,
  );

router
  .route("/:projectId/st/:subTaskId")
  .put(
    mongoIdPathVariableValidator("projectId"),
    mongoIdPathVariableValidator("subTaskId"),
    updateSubTaskValidator(),
    validate,
    validateProjectPermission(AvailableUserRole),
    updateSubTask,
  )
  .delete(
    mongoIdPathVariableValidator("projectId"),
    mongoIdPathVariableValidator("subTaskId"),
    validate,
    validateProjectPermission([
      UserRolesEnum.ADMIN,
      UserRolesEnum.PROJECT_ADMIN,
    ]),
    deleteSubTask,
  );

export default router;
