import { beforeEach, describe, expect, it, vi } from "vitest";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

vi.mock("../../../src/models/user.models.js", () => ({
  User: { findById: vi.fn() },
}));
vi.mock("../../../src/models/projectmember.models.js", () => ({
  ProjectMember: { findOne: vi.fn() },
}));

const { User } = await import("../../../src/models/user.models.js");
const { ProjectMember } =
  await import("../../../src/models/projectmember.models.js");
const { verifyJWT, validateProjectPermission } =
  await import("../../../src/middlewares/auth.middleware.js");
const { UserRolesEnum } = await import("../../../src/utils/constants.js");
const { mockRequest, mockResponse, expectError, runHandler } =
  await import("../../helpers/mock-req-res.js");

const userId = new mongoose.Types.ObjectId();
const projectId = new mongoose.Types.ObjectId();

const signAccessToken = (payload = { _id: userId.toString() }) =>
  jwt.sign(payload, process.env.ACCESS_TOKEN_SECRET, { expiresIn: "1d" });

const mockUserLookup = (user) => {
  User.findById.mockReturnValue({ select: vi.fn().mockResolvedValue(user) });
};

describe("verifyJWT", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("attaches the user from the accessToken cookie", async () => {
    const user = { _id: userId, username: "anoop" };
    mockUserLookup(user);
    const req = mockRequest({ cookies: { accessToken: signAccessToken() } });

    const error = await runHandler(verifyJWT, req, mockResponse());

    expect(error).toBeNull();
    expect(req.user).toBe(user);
    expect(User.findById).toHaveBeenCalledWith(userId.toString());
  });

  it("accepts a Bearer token from the Authorization header", async () => {
    const user = { _id: userId };
    mockUserLookup(user);
    const req = mockRequest({
      headers: { Authorization: `Bearer ${signAccessToken()}` },
    });

    const error = await runHandler(verifyJWT, req, mockResponse());

    expect(error).toBeNull();
    expect(req.user).toBe(user);
  });

  it("rejects requests without a token", async () => {
    const error = await expectError(verifyJWT, mockRequest(), mockResponse());

    expect(error.statusCode).toBe(401);
    expect(error.message).toBe("Unauthorized request");
    expect(User.findById).not.toHaveBeenCalled();
  });

  it("rejects a token signed with the wrong secret", async () => {
    const req = mockRequest({
      cookies: { accessToken: jwt.sign({ _id: userId }, "wrong-secret") },
    });

    const error = await expectError(verifyJWT, req, mockResponse());

    expect(error.statusCode).toBe(401);
    expect(error.message).toBe("Invalid access token");
  });

  it("rejects a valid token whose user no longer exists", async () => {
    mockUserLookup(null);
    const req = mockRequest({ cookies: { accessToken: signAccessToken() } });

    const error = await expectError(verifyJWT, req, mockResponse());

    expect(error.statusCode).toBe(401);
    expect(error.message).toBe("Invalid access token");
  });

  it("never exposes the password or token fields on req.user", async () => {
    const select = vi.fn().mockResolvedValue({ _id: userId });
    User.findById.mockReturnValue({ select });
    const req = mockRequest({ cookies: { accessToken: signAccessToken() } });

    await runHandler(verifyJWT, req, mockResponse());

    expect(select).toHaveBeenCalledWith(
      "-password -refreshToken -emailVerificationToken -emailVerficationExpiry",
    );
  });
});

describe("validateProjectPermission", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const requestForProject = () =>
    mockRequest({
      params: { projectId: projectId.toString() },
      user: { _id: userId },
    });

  it("attaches the membership when no specific role is required", async () => {
    const member = { role: UserRolesEnum.MEMBER };
    ProjectMember.findOne.mockResolvedValue(member);
    const req = requestForProject();

    const error = await runHandler(
      validateProjectPermission(),
      req,
      mockResponse(),
    );

    expect(error).toBeNull();
    expect(req.projectMember).toBe(member);
    expect(ProjectMember.findOne).toHaveBeenCalledWith({
      project: expect.any(mongoose.Types.ObjectId),
      user: expect.any(mongoose.Types.ObjectId),
    });
  });

  it("allows a member whose role is in the allowed list", async () => {
    ProjectMember.findOne.mockResolvedValue({
      role: UserRolesEnum.PROJECT_ADMIN,
    });

    const error = await runHandler(
      validateProjectPermission([
        UserRolesEnum.ADMIN,
        UserRolesEnum.PROJECT_ADMIN,
      ]),
      requestForProject(),
      mockResponse(),
    );

    expect(error).toBeNull();
  });

  it("rejects non-members with 403", async () => {
    ProjectMember.findOne.mockResolvedValue(null);

    const error = await expectError(
      validateProjectPermission([UserRolesEnum.ADMIN]),
      requestForProject(),
      mockResponse(),
    );

    expect(error.statusCode).toBe(403);
    expect(error.message).toBe(
      "You do not have permission to access this project",
    );
  });

  it("rejects members whose role is not allowed", async () => {
    ProjectMember.findOne.mockResolvedValue({ role: UserRolesEnum.MEMBER });

    const error = await expectError(
      validateProjectPermission([UserRolesEnum.ADMIN]),
      requestForProject(),
      mockResponse(),
    );

    expect(error.statusCode).toBe(403);
    expect(error.message).toBe(
      "You do not have permission to perform this action",
    );
  });
});
