import { Router } from "express";
import {
  createNote,
  deleteNote,
  getNoteById,
  getNotes,
  updateNote,
} from "../controllers/note.controllers.js";
import {
  validateProjectPermission,
  verifyJWT,
} from "../middlewares/auth.middleware.js";
import { AvailableUserRole, UserRolesEnum } from "../utils/constants.js";
import { validate } from "../middlewares/validator.middleware.js";
import {
  mongoIdPathVariableValidator,
  noteContentValidator,
} from "../validators/index.js";

const router = Router();

router.use(verifyJWT);

router
  .route("/:projectId")
  .get(
    mongoIdPathVariableValidator("projectId"),
    validate,
    validateProjectPermission(AvailableUserRole),
    getNotes,
  )
  .post(
    mongoIdPathVariableValidator("projectId"),
    noteContentValidator(),
    validate,
    validateProjectPermission([UserRolesEnum.ADMIN]),
    createNote,
  );

router
  .route("/:projectId/n/:noteId")
  .get(
    mongoIdPathVariableValidator("projectId"),
    mongoIdPathVariableValidator("noteId"),
    validate,
    validateProjectPermission(AvailableUserRole),
    getNoteById,
  )
  .put(
    mongoIdPathVariableValidator("projectId"),
    mongoIdPathVariableValidator("noteId"),
    noteContentValidator(),
    validate,
    validateProjectPermission([UserRolesEnum.ADMIN]),
    updateNote,
  )
  .delete(
    mongoIdPathVariableValidator("projectId"),
    mongoIdPathVariableValidator("noteId"),
    validate,
    validateProjectPermission([UserRolesEnum.ADMIN]),
    deleteNote,
  );

export default router;
