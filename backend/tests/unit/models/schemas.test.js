import { describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { Project } from "../../../src/models/project.models.js";
import { ProjectMember } from "../../../src/models/projectmember.models.js";
import { ProjectNote } from "../../../src/models/note.models.js";
import { Subtask } from "../../../src/models/subtask.models.js";
import { Task } from "../../../src/models/task.models.js";
import { TaskStatusEnum, UserRolesEnum } from "../../../src/utils/constants.js";

const id = () => new mongoose.Types.ObjectId();

describe("Project model", () => {
  it("requires a name and a creator", () => {
    const error = new Project({}).validateSync();

    expect(error.errors.name).toBeDefined();
    expect(error.errors.createdBy).toBeDefined();
  });

  it("trims the project name", () => {
    const project = new Project({ name: "  Project Camp  ", createdBy: id() });

    expect(project.name).toBe("Project Camp");
    expect(project.validateSync()).toBeUndefined();
  });
});

describe("ProjectMember model", () => {
  it("defaults new members to the member role", () => {
    const member = new ProjectMember({ user: id(), project: id() });

    expect(member.role).toBe(UserRolesEnum.MEMBER);
    expect(member.validateSync()).toBeUndefined();
  });

  it("accepts the roles from the permission matrix", () => {
    for (const role of Object.values(UserRolesEnum)) {
      const member = new ProjectMember({ user: id(), project: id(), role });
      expect(member.validateSync()).toBeUndefined();
    }
  });

  it("rejects an unknown role", () => {
    const error = new ProjectMember({
      user: id(),
      project: id(),
      role: "owner",
    }).validateSync();

    expect(error.errors.role).toBeDefined();
  });

  it("requires both user and project", () => {
    const error = new ProjectMember({}).validateSync();

    expect(error.errors.user).toBeDefined();
    expect(error.errors.project).toBeDefined();
  });
});

describe("ProjectNote model", () => {
  it("requires project, creator and content", () => {
    const error = new ProjectNote({}).validateSync();

    expect(error.errors.project).toBeDefined();
    expect(error.errors.createdBy).toBeDefined();
    expect(error.errors.content).toBeDefined();
  });

  it("validates a complete note", () => {
    const note = new ProjectNote({
      project: id(),
      createdBy: id(),
      content: "Sprint notes",
    });

    expect(note.validateSync()).toBeUndefined();
  });
});

describe("Task model", () => {
  const validTask = () => ({ title: "Write tests", project: id() });

  it("defaults status to todo and attachments to an empty list", () => {
    const task = new Task(validTask());

    expect(task.status).toBe(TaskStatusEnum.TODO);
    expect(task.attachments).toHaveLength(0);
    expect(task.validateSync()).toBeUndefined();
  });

  it("requires a title and a project", () => {
    const error = new Task({}).validateSync();

    expect(error.errors.title).toBeDefined();
    expect(error.errors.project).toBeDefined();
  });

  it("accepts every kanban status and rejects others", () => {
    for (const status of Object.values(TaskStatusEnum)) {
      expect(
        new Task({ ...validTask(), status }).validateSync(),
      ).toBeUndefined();
    }

    const error = new Task({
      ...validTask(),
      status: "archived",
    }).validateSync();
    expect(error.errors.status).toBeDefined();
  });

  it("stores attachment metadata as a subdocument array", () => {
    const task = new Task({
      ...validTask(),
      attachments: [
        {
          url: "https://res.cloudinary.com/demo/raw/upload/v1/spec.pdf",
          publicId: "attachments/spec",
          originalName: "spec.pdf",
          mimetype: "application/pdf",
          size: 1024,
        },
      ],
    });

    expect(task.validateSync()).toBeUndefined();
    expect(task.attachments[0]._id).toBeDefined();
    expect(task.attachments[0].size).toBe(1024);
  });
});

describe("Subtask model", () => {
  it("defaults isCompleted to false and trims the title", () => {
    const subtask = new Subtask({
      title: "  Add coverage  ",
      task: id(),
      createdBy: id(),
    });

    expect(subtask.title).toBe("Add coverage");
    expect(subtask.isCompleted).toBe(false);
    expect(subtask.validateSync()).toBeUndefined();
  });

  it("requires title, task and creator", () => {
    const error = new Subtask({}).validateSync();

    expect(error.errors.title).toBeDefined();
    expect(error.errors.task).toBeDefined();
    expect(error.errors.createdBy).toBeDefined();
  });
});
