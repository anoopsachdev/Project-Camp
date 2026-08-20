import { Project } from "../models/project.models.js";
import { ProjectMember } from "../models/projectmember.models.js";
import { Task } from "../models/task.models.js";
import { ApiError } from "./api-error.js";
import { toObjectId } from "./object-id.js";

export const getProjectOrThrow = async (
  projectId,
  statusCode = 404,
  message = "Project not found",
) => {
  const project = await Project.findById(projectId);

  if (!project) {
    throw new ApiError(statusCode, message);
  }

  return project;
};

export const getTaskOrThrow = async (
  taskId,
  statusCode = 404,
  message = "Task not found",
) => {
  const task = await Task.findById(taskId);

  if (!task) {
    throw new ApiError(statusCode, message);
  }

  return task;
};

export const findProjectMember = (projectId, userId) =>
  ProjectMember.findOne({
    project: toObjectId(projectId),
    user: toObjectId(userId),
  });
