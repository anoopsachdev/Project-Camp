import { body, param } from "express-validator";
import { AvailableUserRole, AvailableTaskStatus } from "../utils/constants.js";

const userRegisterValidator = () => {
  return [
    body("email")
      .trim()
      .notEmpty()
      .withMessage("Email is required")
      .isEmail()
      .withMessage("Email is invalid"),
    body("username")
      .trim()
      .notEmpty()
      .withMessage("Username is required")
      .isLowercase()
      .withMessage("Username must be in lower case")
      .isLength({ min: 3 })
      .withMessage("Username must be at least 3 characters long"),
    body("password")
      .notEmpty()
      .withMessage("Password is required")
      .isLength({ min: 8, max: 128 })
      .withMessage("Password must be between 8 and 128 characters long"),
    body("fullName").optional().trim(),
  ];
};

const userLoginValidator = () => {
  return [
    body("email")
      .trim()
      .notEmpty()
      .withMessage("Email is required")
      .isEmail()
      .withMessage("Email is invalid"),
    body("password").notEmpty().withMessage("Password is required"),
  ];
};

const userChangeCurrentPasswordValidator = () => {
  return [
    body("oldPassword").notEmpty().withMessage("Old password is required"),
    body("newPassword")
      .notEmpty()
      .withMessage("New password is required")
      .isLength({ min: 8, max: 128 })
      .withMessage("Password must be between 8 and 128 characters long"),
  ];
};

const userForgotPasswordValidator = () => {
  return [
    body("email")
      .trim()
      .notEmpty()
      .withMessage("Email is required")
      .isEmail()
      .withMessage("Email is invalid"),
  ];
};

const userResetForgotPasswordValidator = () => {
  return [
    body("newPassword")
      .notEmpty()
      .withMessage("New password is required")
      .isLength({ min: 8, max: 128 })
      .withMessage("Password must be between 8 and 128 characters long"),
  ];
};

const createProjectValidator = () => {
  return [
    body("name")
      .isString()
      .withMessage("Project name must be a string")
      .trim()
      .notEmpty()
      .withMessage("Project name is required")
      .isLength({ max: 200 })
      .withMessage("Project name must be at most 200 characters long"),
    body("description")
      .optional()
      .isString()
      .withMessage("Description must be a string")
      .trim(),
  ];
};

const addMembertoProjectValidator = () => {
  return [
    body("email")
      .trim()
      .notEmpty()
      .isEmail()
      .withMessage("Valid email is required"),
    body("role").optional().isIn(AvailableUserRole).withMessage("Invalid role"),
  ];
};

const noteContentValidator = () => {
  return [
    body("content")
      .isString()
      .withMessage("Content must be a string")
      .trim()
      .notEmpty()
      .withMessage("Note content is required"),
  ];
};

const updateMemberRoleValidator = () => {
  return [
    body("newRole")
      .notEmpty()
      .withMessage("New role is required")
      .isIn(AvailableUserRole)
      .withMessage("Invalid role"),
  ];
};

const mongoIdPathVariableValidator = (idName) => {
  return [
    param(idName).notEmpty().isMongoId().withMessage(`Invalid ${idName}`),
  ];
};

const createTaskValidator = () => {
  return [
    body("title")
      .isString()
      .withMessage("Task title must be a string")
      .trim()
      .notEmpty()
      .withMessage("Task title is required"),
    body("description")
      .optional()
      .isString()
      .withMessage("Description must be a string")
      .trim(),
    body("status")
      .optional()
      .isIn(AvailableTaskStatus)
      .withMessage("Invalid status"),
    body("assignedTo").optional().isMongoId().withMessage("Invalid user ID"),
  ];
};

const updateTaskValidator = () => {
  return [
    body("title")
      .optional()
      .trim()
      .notEmpty()
      .withMessage("Task title cannot be empty"),
    body("description").optional().trim(),
    body("status")
      .optional()
      .isIn(AvailableTaskStatus)
      .withMessage("Invalid status"),
    body("assignedTo").optional().isMongoId().withMessage("Invalid user ID"),
  ];
};

const createSubTaskValidator = () => {
  return [
    body("title")
      .isString()
      .withMessage("Subtask title must be a string")
      .trim()
      .notEmpty()
      .withMessage("Subtask title is required"),
  ];
};

const updateSubTaskValidator = () => {
  return [
    body("title")
      .optional()
      .trim()
      .notEmpty()
      .withMessage("Subtask title cannot be empty"),
    body("isCompleted")
      .optional()
      .isBoolean()
      .withMessage("isCompleted must be a boolean"),
  ];
};

export {
  userRegisterValidator,
  userLoginValidator,
  userChangeCurrentPasswordValidator,
  userForgotPasswordValidator,
  userResetForgotPasswordValidator,
  createProjectValidator,
  addMembertoProjectValidator,
  noteContentValidator,
  updateMemberRoleValidator,
  mongoIdPathVariableValidator,
  createTaskValidator,
  updateTaskValidator,
  createSubTaskValidator,
  updateSubTaskValidator,
};
