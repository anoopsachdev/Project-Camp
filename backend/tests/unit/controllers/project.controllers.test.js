import { beforeEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";

vi.mock("../../../src/models/user.models.js", () => ({
  User: { findOne: vi.fn() },
}));
vi.mock("../../../src/models/project.models.js", () => ({
  Project: {
    findById: vi.fn(),
    create: vi.fn(),
    findByIdAndUpdate: vi.fn(),
    findByIdAndDelete: vi.fn(),
  },
}));
vi.mock("../../../src/models/projectmember.models.js", () => ({
  ProjectMember: {
    aggregate: vi.fn(),
    create: vi.fn(),
    findOne: vi.fn(),
    findOneAndUpdate: vi.fn(),
    findByIdAndUpdate: vi.fn(),
    findByIdAndDelete: vi.fn(),
  },
}));

const { User } = await import("../../../src/models/user.models.js");
const { Project } = await import("../../../src/models/project.models.js");
const { ProjectMember } =
  await import("../../../src/models/projectmember.models.js");
const { UserRolesEnum } = await import("../../../src/utils/constants.js");
const {
  addMembersToProject,
  createProject,
  deleteMember,
  deleteProject,
  getProjectById,
  getProjectMembers,
  getProjects,
  updateMemberRole,
  updateProject,
} = await import("../../../src/controllers/project.controllers.js");
const { expectError, lastJson, mockRequest, mockResponse, runHandler } =
  await import("../../helpers/mock-req-res.js");

const userId = new mongoose.Types.ObjectId();
const projectId = new mongoose.Types.ObjectId().toString();
const memberId = new mongoose.Types.ObjectId();

beforeEach(() => {
  vi.clearAllMocks();
});

describe("getProjects", () => {
  it("aggregates the projects the current user is a member of", async () => {
    const projects = [{ project: { name: "Project Camp" }, role: "admin" }];
    ProjectMember.aggregate.mockResolvedValue(projects);
    const res = mockResponse();

    await runHandler(getProjects, mockRequest({ user: { _id: userId } }), res);

    const pipeline = ProjectMember.aggregate.mock.calls[0][0];
    expect(pipeline[0].$match.user.toString()).toBe(userId.toString());
    expect(pipeline.some((stage) => stage.$unwind === "$projectDetails")).toBe(
      true,
    );
    expect(lastJson(res).data).toBe(projects);
  });
});

describe("getProjectById", () => {
  it("returns the project", async () => {
    const project = { _id: projectId, name: "Project Camp" };
    Project.findById.mockResolvedValue(project);
    const res = mockResponse();

    await runHandler(
      getProjectById,
      mockRequest({ params: { projectId } }),
      res,
    );

    expect(lastJson(res).data).toBe(project);
  });

  it("404s when missing", async () => {
    Project.findById.mockResolvedValue(null);

    const error = await expectError(
      getProjectById,
      mockRequest({ params: { projectId } }),
      mockResponse(),
    );

    expect(error.statusCode).toBe(404);
    expect(error.message).toBe("Project not found");
  });
});

describe("createProject", () => {
  it("creates the project and makes the creator an admin member", async () => {
    const project = { _id: projectId, name: "Project Camp" };
    Project.create.mockResolvedValue(project);
    ProjectMember.create.mockResolvedValue({});
    const res = mockResponse();

    await runHandler(
      createProject,
      mockRequest({
        body: { name: "Project Camp", description: "desc" },
        user: { _id: userId },
      }),
      res,
    );

    expect(Project.create).toHaveBeenCalledWith({
      name: "Project Camp",
      description: "desc",
      createdBy: expect.any(mongoose.Types.ObjectId),
    });
    expect(ProjectMember.create).toHaveBeenCalledWith(
      expect.objectContaining({ role: UserRolesEnum.ADMIN }),
    );
    expect(res.status).toHaveBeenCalledWith(201);
  });
});

describe("updateProject", () => {
  it("updates name and description", async () => {
    const updated = { _id: projectId, name: "Renamed" };
    Project.findByIdAndUpdate.mockResolvedValue(updated);
    const res = mockResponse();

    await runHandler(
      updateProject,
      mockRequest({
        params: { projectId },
        body: { name: "Renamed", description: "new" },
      }),
      res,
    );

    expect(Project.findByIdAndUpdate).toHaveBeenCalledWith(
      projectId,
      { name: "Renamed", description: "new" },
      { new: true },
    );
    expect(lastJson(res).data).toBe(updated);
  });

  it("404s when the project is missing", async () => {
    Project.findByIdAndUpdate.mockResolvedValue(null);

    const error = await expectError(
      updateProject,
      mockRequest({ params: { projectId }, body: {} }),
      mockResponse(),
    );

    expect(error.statusCode).toBe(404);
  });
});

describe("deleteProject", () => {
  it("deletes the project", async () => {
    Project.findByIdAndDelete.mockResolvedValue({ _id: projectId });
    const res = mockResponse();

    await runHandler(
      deleteProject,
      mockRequest({ params: { projectId } }),
      res,
    );

    expect(lastJson(res).message).toBe("Project deleted successfully");
  });

  it("404s when the project is missing", async () => {
    Project.findByIdAndDelete.mockResolvedValue(null);

    const error = await expectError(
      deleteProject,
      mockRequest({ params: { projectId } }),
      mockResponse(),
    );

    expect(error.statusCode).toBe(404);
  });
});

describe("addMembersToProject", () => {
  it("upserts the membership for the invited user", async () => {
    User.findOne.mockResolvedValue({ _id: memberId });
    ProjectMember.findOneAndUpdate.mockResolvedValue({});
    const res = mockResponse();

    await runHandler(
      addMembersToProject,
      mockRequest({
        params: { projectId },
        body: { email: "member@example.com", role: UserRolesEnum.MEMBER },
      }),
      res,
    );

    expect(User.findOne).toHaveBeenCalledWith({ email: "member@example.com" });
    expect(ProjectMember.findOneAndUpdate).toHaveBeenCalledWith(
      { user: memberId, project: projectId },
      { role: UserRolesEnum.MEMBER },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    expect(res.status).toHaveBeenCalledWith(201);
  });

  it("404s when the invited user has no account", async () => {
    User.findOne.mockResolvedValue(null);

    const error = await expectError(
      addMembersToProject,
      mockRequest({
        params: { projectId },
        body: { email: "ghost@example.com" },
      }),
      mockResponse(),
    );

    expect(error.statusCode).toBe(404);
    expect(error.message).toBe("User does not exists");
    expect(ProjectMember.findOneAndUpdate).not.toHaveBeenCalled();
  });
});

describe("getProjectMembers", () => {
  it("aggregates the members with their public user fields", async () => {
    Project.findById.mockResolvedValue({ _id: projectId });
    const members = [{ role: "admin", user: { username: "anoop" } }];
    ProjectMember.aggregate.mockResolvedValue(members);
    const res = mockResponse();

    await runHandler(
      getProjectMembers,
      mockRequest({ params: { projectId } }),
      res,
    );

    expect(lastJson(res).data).toBe(members);
    const pipeline = ProjectMember.aggregate.mock.calls[0][0];
    expect(pipeline[1].$lookup.from).toBe("users");
  });

  it("404s when the project is missing", async () => {
    Project.findById.mockResolvedValue(null);

    const error = await expectError(
      getProjectMembers,
      mockRequest({ params: { projectId } }),
      mockResponse(),
    );

    expect(error.statusCode).toBe(404);
    expect(ProjectMember.aggregate).not.toHaveBeenCalled();
  });
});

describe("updateMemberRole", () => {
  const request = (newRole) =>
    mockRequest({
      params: { projectId, userId: memberId.toString() },
      body: { newRole },
    });

  it("updates the role of an existing member", async () => {
    ProjectMember.findOne.mockResolvedValue({ _id: "membership-id" });
    const updated = { _id: "membership-id", role: UserRolesEnum.PROJECT_ADMIN };
    ProjectMember.findByIdAndUpdate.mockResolvedValue(updated);
    const res = mockResponse();

    await runHandler(
      updateMemberRole,
      request(UserRolesEnum.PROJECT_ADMIN),
      res,
    );

    expect(ProjectMember.findByIdAndUpdate).toHaveBeenCalledWith(
      "membership-id",
      { role: UserRolesEnum.PROJECT_ADMIN },
      { new: true },
    );
    expect(lastJson(res).data).toBe(updated);
  });

  it("rejects a role outside the permission matrix", async () => {
    const error = await expectError(
      updateMemberRole,
      request("owner"),
      mockResponse(),
    );

    expect(error.statusCode).toBe(400);
    expect(error.message).toBe("Invalid Role");
    expect(ProjectMember.findOne).not.toHaveBeenCalled();
  });

  it("400s when the user is not a member of the project", async () => {
    ProjectMember.findOne.mockResolvedValue(null);

    const error = await expectError(
      updateMemberRole,
      request(UserRolesEnum.MEMBER),
      mockResponse(),
    );

    expect(error.statusCode).toBe(400);
    expect(error.message).toBe("Project member not found");
  });

  it("400s when the membership disappears mid-update", async () => {
    ProjectMember.findOne.mockResolvedValue({ _id: "membership-id" });
    ProjectMember.findByIdAndUpdate.mockResolvedValue(null);

    const error = await expectError(
      updateMemberRole,
      request(UserRolesEnum.MEMBER),
      mockResponse(),
    );

    expect(error.statusCode).toBe(400);
  });
});

describe("deleteMember", () => {
  const request = () =>
    mockRequest({ params: { projectId, userId: memberId.toString() } });

  it("removes the membership", async () => {
    ProjectMember.findOne.mockResolvedValue({ _id: "membership-id" });
    ProjectMember.findByIdAndDelete.mockResolvedValue({ _id: "membership-id" });
    const res = mockResponse();

    await runHandler(deleteMember, request(), res);

    expect(ProjectMember.findByIdAndDelete).toHaveBeenCalledWith(
      "membership-id",
    );
    expect(lastJson(res).message).toBe("Project member deleted successfully");
  });

  it("400s when the user is not a member", async () => {
    ProjectMember.findOne.mockResolvedValue(null);

    const error = await expectError(deleteMember, request(), mockResponse());

    expect(error.statusCode).toBe(400);
    expect(ProjectMember.findByIdAndDelete).not.toHaveBeenCalled();
  });

  it("400s when the membership disappears mid-delete", async () => {
    ProjectMember.findOne.mockResolvedValue({ _id: "membership-id" });
    ProjectMember.findByIdAndDelete.mockResolvedValue(null);

    const error = await expectError(deleteMember, request(), mockResponse());

    expect(error.statusCode).toBe(400);
  });
});
