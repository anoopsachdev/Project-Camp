import { Router } from "express";
import {
  addMembersToProject,
  createProject,
  deleteMember,
  getProjects,
  getProjectById,
  getProjectMembers,
  updateProject,
  deleteProject,
  updateMemberRole,
} from "../controllers/project.controllers.js";
import { validate } from "../middlewares/validator.middleware.js";
import {
  createProjectValidator,
  addMembertoProjectValidator,
  mongoIdPathVariableValidator,
  updateMemberRoleValidator,
} from "../validators/index.js";
import {
  verifyJWT,
  validateProjectPermission,
} from "../middlewares/auth.middleware.js";
import { AvailableUserRole, UserRolesEnum } from "../utils/constants.js";

const router = Router();
router.use(verifyJWT);

router
  .route("/")
  .get(getProjects)
  .post(createProjectValidator(), validate, createProject);

router
  .route("/:projectId")
  .get(
    mongoIdPathVariableValidator("projectId"),
    validate,
    validateProjectPermission(AvailableUserRole),
    getProjectById,
  )
  .put(
    mongoIdPathVariableValidator("projectId"),
    createProjectValidator(),
    validate,
    validateProjectPermission([UserRolesEnum.ADMIN]),
    updateProject,
  )
  .delete(
    mongoIdPathVariableValidator("projectId"),
    validate,
    validateProjectPermission([UserRolesEnum.ADMIN]),
    deleteProject,
  );

router
  .route("/:projectId/members")
  .get(
    mongoIdPathVariableValidator("projectId"),
    validate,
    validateProjectPermission(AvailableUserRole),
    getProjectMembers,
  )
  .post(
    mongoIdPathVariableValidator("projectId"),
    addMembertoProjectValidator(),
    validate,
    validateProjectPermission([UserRolesEnum.ADMIN]),
    addMembersToProject,
  );

router
  .route("/:projectId/members/:userId")
  .put(
    mongoIdPathVariableValidator("projectId"),
    mongoIdPathVariableValidator("userId"),
    updateMemberRoleValidator(),
    validate,
    validateProjectPermission([UserRolesEnum.ADMIN]),
    updateMemberRole,
  )
  .delete(
    mongoIdPathVariableValidator("projectId"),
    mongoIdPathVariableValidator("userId"),
    validate,
    validateProjectPermission([UserRolesEnum.ADMIN]),
    deleteMember,
  );

export default router;
