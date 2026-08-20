import { beforeEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";

vi.mock("../../../src/models/project.models.js", () => ({
  Project: { findById: vi.fn() },
}));
vi.mock("../../../src/models/projectmember.models.js", () => ({
  ProjectMember: { findOne: vi.fn() },
}));
vi.mock("../../../src/models/task.models.js", () => ({
  Task: {
    aggregate: vi.fn(),
    create: vi.fn(),
    findById: vi.fn(),
    findByIdAndUpdate: vi.fn(),
    findByIdAndDelete: vi.fn(),
  },
}));
vi.mock("../../../src/models/subtask.models.js", () => ({
  Subtask: {
    create: vi.fn(),
    findByIdAndUpdate: vi.fn(),
    findByIdAndDelete: vi.fn(),
    deleteMany: vi.fn(),
  },
}));
vi.mock("../../../src/config/cloudinary.js", () => ({
  uploadToCloudinary: vi.fn(),
  deleteFromCloudinary: vi.fn(),
  getPublicIdFromUrl: vi.fn(),
  default: { config: vi.fn() },
}));

const { Project } = await import("../../../src/models/project.models.js");
const { ProjectMember } =
  await import("../../../src/models/projectmember.models.js");
const { Task } = await import("../../../src/models/task.models.js");
const { Subtask } = await import("../../../src/models/subtask.models.js");
const { uploadToCloudinary, deleteFromCloudinary, getPublicIdFromUrl } =
  await import("../../../src/config/cloudinary.js");
const { UserRolesEnum } = await import("../../../src/utils/constants.js");
const {
  createSubTask,
  createTask,
  deleteAttachment,
  deleteSubTask,
  deleteTask,
  getTaskById,
  getTasks,
  updateSubTask,
  updateTask,
} = await import("../../../src/controllers/task.controllers.js");
const { expectError, lastJson, mockRequest, mockResponse, runHandler } =
  await import("../../helpers/mock-req-res.js");

const projectId = new mongoose.Types.ObjectId().toString();
const taskId = new mongoose.Types.ObjectId().toString();
const subTaskId = new mongoose.Types.ObjectId().toString();
const userId = new mongoose.Types.ObjectId();
const assigneeId = new mongoose.Types.ObjectId().toString();

const fileFixture = (overrides = {}) => ({
  buffer: Buffer.from("bytes"),
  originalname: "spec.pdf",
  mimetype: "application/pdf",
  size: 2048,
  ...overrides,
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("getTasks", () => {
  it("aggregates the project tasks with assignee and subtasks", async () => {
    Project.findById.mockResolvedValue({ _id: projectId });
    const tasks = [{ title: "Write tests" }];
    Task.aggregate.mockResolvedValue(tasks);
    const res = mockResponse();

    await runHandler(getTasks, mockRequest({ params: { projectId } }), res);

    const pipeline = Task.aggregate.mock.calls[0][0];
    expect(pipeline[0].$match.project.toString()).toBe(projectId);
    expect(pipeline[1].$lookup.from).toBe("users");
    expect(pipeline[2].$lookup.from).toBe("subtasks");
    expect(lastJson(res).data).toBe(tasks);
  });

  it("404s when the project is missing", async () => {
    Project.findById.mockResolvedValue(null);

    const error = await expectError(
      getTasks,
      mockRequest({ params: { projectId } }),
      mockResponse(),
    );

    expect(error.statusCode).toBe(404);
    expect(Task.aggregate).not.toHaveBeenCalled();
  });
});

describe("createTask", () => {
  const request = (overrides = {}) =>
    mockRequest({
      params: { projectId },
      body: { title: "Write tests", description: "unit tests" },
      user: { _id: userId },
      ...overrides,
    });

  it("creates a task without attachments", async () => {
    Project.findById.mockResolvedValue({ _id: projectId });
    const created = { _id: taskId };
    Task.create.mockResolvedValue(created);
    const res = mockResponse();

    const error = await runHandler(createTask, request(), res);

    expect(error).toBeNull();
    expect(Task.create).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Write tests", attachments: [] }),
    );
    expect(res.status).toHaveBeenCalledWith(201);
    expect(lastJson(res).data).toBe(created);
  });

  it("uploads every file and stores the returned attachment metadata", async () => {
    Project.findById.mockResolvedValue({ _id: projectId });
    uploadToCloudinary.mockResolvedValue({
      secure_url: "https://cdn/spec.pdf",
      public_id: "attachments/spec",
    });
    Task.create.mockResolvedValue({ _id: taskId });

    await runHandler(
      createTask,
      request({
        files: [fileFixture(), fileFixture({ originalname: "b.pdf" })],
      }),
      mockResponse(),
    );

    expect(uploadToCloudinary).toHaveBeenCalledTimes(2);
    expect(uploadToCloudinary).toHaveBeenCalledWith(
      expect.any(Buffer),
      "spec.pdf",
      "project-camp/attachments",
    );
    expect(Task.create.mock.calls[0][0].attachments).toEqual([
      {
        url: "https://cdn/spec.pdf",
        publicId: "attachments/spec",
        originalName: "spec.pdf",
        mimetype: "application/pdf",
        size: 2048,
      },
      expect.objectContaining({ originalName: "b.pdf" }),
    ]);
  });

  it("500s when an attachment upload fails", async () => {
    Project.findById.mockResolvedValue({ _id: projectId });
    uploadToCloudinary.mockRejectedValue(new Error("cloudinary down"));

    const error = await expectError(
      createTask,
      request({ files: [fileFixture()] }),
      mockResponse(),
    );

    expect(error.statusCode).toBe(500);
    expect(error.message).toBe("Failed to upload attachment");
    expect(Task.create).not.toHaveBeenCalled();
  });

  it("rejects an assignee who is not a project member", async () => {
    Project.findById.mockResolvedValue({ _id: projectId });
    ProjectMember.findOne.mockResolvedValue(null);

    const error = await expectError(
      createTask,
      request({
        body: { title: "Write tests", assignedTo: assigneeId },
      }),
      mockResponse(),
    );

    expect(error.statusCode).toBe(400);
    expect(error.message).toBe("Assigned user is not a member of this project");
  });

  it("accepts an assignee who is a project member", async () => {
    Project.findById.mockResolvedValue({ _id: projectId });
    ProjectMember.findOne.mockResolvedValue({ role: UserRolesEnum.MEMBER });
    Task.create.mockResolvedValue({ _id: taskId });

    const error = await runHandler(
      createTask,
      request({ body: { title: "Write tests", assignedTo: assigneeId } }),
      mockResponse(),
    );

    expect(error).toBeNull();
    expect(Task.create.mock.calls[0][0].assignedTo.toString()).toBe(assigneeId);
  });

  it("404s when the project is missing", async () => {
    Project.findById.mockResolvedValue(null);

    const error = await expectError(createTask, request(), mockResponse());

    expect(error.statusCode).toBe(404);
  });
});

describe("getTaskById", () => {
  it("returns the first aggregation result", async () => {
    const task = { _id: taskId, subTasks: [] };
    Task.aggregate.mockResolvedValue([task]);
    const res = mockResponse();

    await runHandler(getTaskById, mockRequest({ params: { taskId } }), res);

    expect(lastJson(res).data).toBe(task);
  });

  it("404s when the aggregation is empty", async () => {
    Task.aggregate.mockResolvedValue([]);

    const error = await expectError(
      getTaskById,
      mockRequest({ params: { taskId } }),
      mockResponse(),
    );

    expect(error.statusCode).toBe(404);
    expect(error.message).toBe("Task not found");
  });
});

describe("updateTask", () => {
  const request = (overrides = {}) =>
    mockRequest({
      params: { taskId },
      body: { title: "Renamed", status: "in_progress" },
      ...overrides,
    });

  it("updates the fields and keeps the existing assignee", async () => {
    const existing = {
      _id: taskId,
      project: projectId,
      assignedTo: assigneeId,
    };
    Task.findById.mockResolvedValue(existing);
    Task.findByIdAndUpdate.mockResolvedValue({ _id: taskId, title: "Renamed" });
    const res = mockResponse();

    await runHandler(updateTask, request(), res);

    const [id, payload, options] = Task.findByIdAndUpdate.mock.calls[0];
    expect(id).toBe(taskId);
    expect(payload.$set).toMatchObject({
      title: "Renamed",
      status: "in_progress",
      assignedTo: assigneeId,
    });
    expect(payload.$push).toBeUndefined();
    expect(options).toEqual({ new: true });
    expect(lastJson(res).message).toBe("Task updated successfully");
  });

  it("pushes a newly uploaded attachment", async () => {
    Task.findById.mockResolvedValue({ _id: taskId, project: projectId });
    uploadToCloudinary.mockResolvedValue({
      secure_url: "https://cdn/spec.pdf",
      public_id: "attachments/spec",
    });
    Task.findByIdAndUpdate.mockResolvedValue({ _id: taskId });

    await runHandler(
      updateTask,
      request({ file: fileFixture() }),
      mockResponse(),
    );

    expect(Task.findByIdAndUpdate.mock.calls[0][1].$push).toEqual({
      attachments: {
        url: "https://cdn/spec.pdf",
        publicId: "attachments/spec",
        originalName: "spec.pdf",
        mimetype: "application/pdf",
        size: 2048,
      },
    });
  });

  it("500s when the attachment upload fails", async () => {
    Task.findById.mockResolvedValue({ _id: taskId, project: projectId });
    uploadToCloudinary.mockRejectedValue(new Error("cloudinary down"));

    const error = await expectError(
      updateTask,
      request({ file: fileFixture() }),
      mockResponse(),
    );

    expect(error.statusCode).toBe(500);
    expect(Task.findByIdAndUpdate).not.toHaveBeenCalled();
  });

  it("rejects reassigning to a non-member", async () => {
    Task.findById.mockResolvedValue({ _id: taskId, project: projectId });
    ProjectMember.findOne.mockResolvedValue(null);

    const error = await expectError(
      updateTask,
      request({ body: { assignedTo: assigneeId } }),
      mockResponse(),
    );

    expect(error.statusCode).toBe(400);
    expect(error.message).toBe("Assigned user is not a member of this project");
  });

  it("404s when the task is missing", async () => {
    Task.findById.mockResolvedValue(null);

    const error = await expectError(updateTask, request(), mockResponse());

    expect(error.statusCode).toBe(404);
  });
});

describe("deleteTask", () => {
  it("deletes the task and its subtasks", async () => {
    Task.findByIdAndDelete.mockResolvedValue({ _id: taskId });
    Subtask.deleteMany.mockResolvedValue({ deletedCount: 2 });
    const res = mockResponse();

    await runHandler(deleteTask, mockRequest({ params: { taskId } }), res);

    expect(Subtask.deleteMany).toHaveBeenCalledWith({
      task: expect.any(mongoose.Types.ObjectId),
    });
    expect(lastJson(res).message).toBe("Task deleted successfully");
  });

  it("404s when the task is missing", async () => {
    Task.findByIdAndDelete.mockResolvedValue(null);

    const error = await expectError(
      deleteTask,
      mockRequest({ params: { taskId } }),
      mockResponse(),
    );

    expect(error.statusCode).toBe(404);
    expect(Subtask.deleteMany).not.toHaveBeenCalled();
  });
});

describe("subtasks", () => {
  it("creates a subtask under an existing task", async () => {
    Task.findById.mockResolvedValue({ _id: taskId });
    const created = { _id: subTaskId, title: "Add coverage" };
    Subtask.create.mockResolvedValue(created);
    const res = mockResponse();

    await runHandler(
      createSubTask,
      mockRequest({
        params: { taskId },
        body: { title: "Add coverage" },
        user: { _id: userId },
      }),
      res,
    );

    expect(Subtask.create).toHaveBeenCalledWith({
      title: "Add coverage",
      task: expect.any(mongoose.Types.ObjectId),
      createdBy: expect.any(mongoose.Types.ObjectId),
    });
    expect(res.status).toHaveBeenCalledWith(201);
    expect(lastJson(res).data).toBe(created);
  });

  it("404s when creating a subtask for a missing task", async () => {
    Task.findById.mockResolvedValue(null);

    const error = await expectError(
      createSubTask,
      mockRequest({
        params: { taskId },
        body: { title: "x" },
        user: { _id: userId },
      }),
      mockResponse(),
    );

    expect(error.statusCode).toBe(404);
    expect(Subtask.create).not.toHaveBeenCalled();
  });

  it("updates the title and completion state", async () => {
    Subtask.findByIdAndUpdate.mockResolvedValue({ _id: subTaskId });
    const res = mockResponse();

    await runHandler(
      updateSubTask,
      mockRequest({
        params: { subTaskId },
        body: { title: "Done bit", isCompleted: true },
      }),
      res,
    );

    expect(Subtask.findByIdAndUpdate).toHaveBeenCalledWith(
      subTaskId,
      { title: "Done bit", isCompleted: true },
      { new: true },
    );
    expect(lastJson(res).message).toBe("Subtask updated successfully");
  });

  it("404s when updating a missing subtask", async () => {
    Subtask.findByIdAndUpdate.mockResolvedValue(null);

    const error = await expectError(
      updateSubTask,
      mockRequest({ params: { subTaskId }, body: {} }),
      mockResponse(),
    );

    expect(error.statusCode).toBe(404);
  });

  it("deletes a subtask", async () => {
    Subtask.findByIdAndDelete.mockResolvedValue({ _id: subTaskId });
    const res = mockResponse();

    await runHandler(
      deleteSubTask,
      mockRequest({ params: { subTaskId } }),
      res,
    );

    expect(lastJson(res).message).toBe("Subtask deleted successfully");
  });

  it("404s when deleting a missing subtask", async () => {
    Subtask.findByIdAndDelete.mockResolvedValue(null);

    const error = await expectError(
      deleteSubTask,
      mockRequest({ params: { subTaskId } }),
      mockResponse(),
    );

    expect(error.statusCode).toBe(404);
  });
});

describe("deleteAttachment", () => {
  const attachmentId = new mongoose.Types.ObjectId().toString();

  const taskWithAttachment = (attachment, overrides = {}) => ({
    _id: taskId,
    project: { toString: () => projectId },
    assignedBy: { toString: () => userId.toString() },
    attachments: {
      id: vi.fn(() => attachment),
      pull: vi.fn(),
    },
    save: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  });

  const request = () =>
    mockRequest({
      params: { projectId, taskId, attachmentId },
      user: { _id: userId },
    });

  it("removes a Cloudinary attachment by public id", async () => {
    const task = taskWithAttachment({
      publicId: "attachments/spec",
      url: "https://res.cloudinary.com/demo/raw/upload/v1/attachments/spec.pdf",
    });
    Task.findById.mockResolvedValue(task);
    ProjectMember.findOne.mockResolvedValue({ role: UserRolesEnum.ADMIN });
    const res = mockResponse();

    const error = await runHandler(deleteAttachment, request(), res);

    expect(error).toBeNull();
    expect(deleteFromCloudinary).toHaveBeenCalledWith("attachments/spec");
    expect(task.attachments.pull).toHaveBeenCalledWith(attachmentId);
    expect(task.save).toHaveBeenCalled();
    expect(lastJson(res).message).toBe("Attachment deleted successfully");
  });

  it("derives the public id when the attachment only stores a Cloudinary url", async () => {
    Task.findById.mockResolvedValue(
      taskWithAttachment({
        url: "https://res.cloudinary.com/demo/raw/upload/v1/attachments/spec.pdf",
      }),
    );
    ProjectMember.findOne.mockResolvedValue({
      role: UserRolesEnum.PROJECT_ADMIN,
    });
    getPublicIdFromUrl.mockReturnValue("attachments/spec");

    await runHandler(deleteAttachment, request(), mockResponse());

    expect(getPublicIdFromUrl).toHaveBeenCalled();
    expect(deleteFromCloudinary).toHaveBeenCalledWith("attachments/spec");
  });

  it("still removes the attachment when the remote delete fails", async () => {
    const task = taskWithAttachment({ publicId: "attachments/spec" });
    Task.findById.mockResolvedValue(task);
    ProjectMember.findOne.mockResolvedValue({ role: UserRolesEnum.ADMIN });
    deleteFromCloudinary.mockRejectedValue(new Error("cloudinary down"));

    const error = await runHandler(deleteAttachment, request(), mockResponse());

    expect(error).toBeNull();
    expect(task.attachments.pull).toHaveBeenCalled();
  });

  it("lets a plain member delete an attachment on a task they created", async () => {
    const task = taskWithAttachment({ publicId: "attachments/spec" });
    Task.findById.mockResolvedValue(task);
    ProjectMember.findOne.mockResolvedValue({ role: UserRolesEnum.MEMBER });

    const error = await runHandler(deleteAttachment, request(), mockResponse());

    expect(error).toBeNull();
  });

  it("403s for a plain member who did not create the task", async () => {
    Task.findById.mockResolvedValue(
      taskWithAttachment(
        { publicId: "attachments/spec" },
        { assignedBy: { toString: () => "another-user" } },
      ),
    );
    ProjectMember.findOne.mockResolvedValue({ role: UserRolesEnum.MEMBER });

    const error = await expectError(
      deleteAttachment,
      request(),
      mockResponse(),
    );

    expect(error.statusCode).toBe(403);
    expect(error.message).toBe(
      "You don't have permission to delete attachments on this task",
    );
  });

  it("403s for a non-member", async () => {
    Task.findById.mockResolvedValue(taskWithAttachment({}));
    ProjectMember.findOne.mockResolvedValue(null);

    const error = await expectError(
      deleteAttachment,
      request(),
      mockResponse(),
    );

    expect(error.statusCode).toBe(403);
    expect(error.message).toBe("You are not a member of this project");
  });

  it("400s when the task belongs to another project", async () => {
    Task.findById.mockResolvedValue(
      taskWithAttachment({}, { project: { toString: () => "other-project" } }),
    );

    const error = await expectError(
      deleteAttachment,
      request(),
      mockResponse(),
    );

    expect(error.statusCode).toBe(400);
    expect(error.message).toBe("Task does not belong to this project");
  });

  it("404s when the attachment is not on the task", async () => {
    Task.findById.mockResolvedValue(taskWithAttachment(null));
    ProjectMember.findOne.mockResolvedValue({ role: UserRolesEnum.ADMIN });

    const error = await expectError(
      deleteAttachment,
      request(),
      mockResponse(),
    );

    expect(error.statusCode).toBe(404);
    expect(error.message).toBe("Attachment not found");
  });

  it("404s when the task does not exist", async () => {
    Task.findById.mockResolvedValue(null);

    const error = await expectError(
      deleteAttachment,
      request(),
      mockResponse(),
    );

    expect(error.statusCode).toBe(404);
    expect(error.message).toBe("Task not found");
  });
});
