import { beforeEach, describe, expect, it, vi } from "vitest";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

vi.mock("../../../src/models/user.models.js", () => ({
  User: {
    findOne: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    findByIdAndUpdate: vi.fn(),
  },
}));
vi.mock("../../../src/utils/mails.js", () => ({
  sendEmail: vi.fn().mockResolvedValue(undefined),
  emailVerificationMailgenContent: vi.fn((username, url) => ({
    username,
    url,
  })),
  forgotPasswordMailgenContent: vi.fn((username, url) => ({ username, url })),
}));

const { User } = await import("../../../src/models/user.models.js");
const {
  sendEmail,
  emailVerificationMailgenContent,
  forgotPasswordMailgenContent,
} = await import("../../../src/utils/mails.js");
const {
  changePassword,
  forgotPasswordRequest,
  getCurrentUser,
  login,
  logoutUser,
  refreshAccessToken,
  registerUser,
  resendEmailVerification,
  resetForgotPassword,
  verifyEmail,
} = await import("../../../src/controllers/auth.controllers.js");
const { expectError, lastJson, mockRequest, mockResponse, runHandler } =
  await import("../../helpers/mock-req-res.js");

const userId = new mongoose.Types.ObjectId();

const sha256 = (value) =>
  crypto.createHash("sha256").update(value).digest("hex");

const userDoc = (overrides = {}) => ({
  _id: userId,
  email: "anoop@example.com",
  username: "anoop",
  isEmailVerified: false,
  save: vi.fn().mockResolvedValue(undefined),
  isPasswordCorrect: vi.fn().mockResolvedValue(true),
  generateAccessToken: vi.fn(() => "access-token"),
  generateRefreshToken: vi.fn(() => "refresh-token"),
  generateTemporaryToken: vi.fn(() => ({
    unHashedToken: "plain-token",
    hashedToken: sha256("plain-token"),
    tokenExpiry: Date.now() + 20 * 60 * 1000,
  })),
  ...overrides,
});

const mockSelect = (value) => ({ select: vi.fn().mockResolvedValue(value) });

beforeEach(() => {
  vi.clearAllMocks();
});

describe("registerUser", () => {
  const request = () =>
    mockRequest({
      body: {
        email: "anoop@example.com",
        username: "anoop",
        password: "secret",
        fullName: "Anoop",
      },
      headers: { host: "localhost:8000" },
    });

  it("creates the user, stores a verification token and emails the link", async () => {
    User.findOne.mockResolvedValue(null);
    const user = userDoc();
    User.create.mockResolvedValue(user);
    User.findById.mockReturnValue(
      mockSelect({ _id: userId, username: "anoop" }),
    );
    const res = mockResponse();

    const error = await runHandler(registerUser, request(), res);

    expect(error).toBeNull();
    expect(User.create).toHaveBeenCalledWith({
      email: "anoop@example.com",
      username: "anoop",
      password: "secret",
      fullName: "Anoop",
    });
    expect(user.emailVerificationToken).toBe(sha256("plain-token"));
    expect(user.save).toHaveBeenCalledWith({ validateBeforeSave: false });
    expect(emailVerificationMailgenContent).toHaveBeenCalledWith(
      "anoop",
      "http://localhost:8000/api/v1/auth/verify-email/plain-token",
    );
    expect(sendEmail).toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(201);
  });

  it("409s when the email or username is taken", async () => {
    User.findOne.mockResolvedValue({ _id: userId });

    const error = await expectError(registerUser, request(), mockResponse());

    expect(error.statusCode).toBe(409);
    expect(error.message).toBe("User with email or username already exists");
    expect(User.create).not.toHaveBeenCalled();
  });

  it("500s when the created user cannot be read back", async () => {
    User.findOne.mockResolvedValue(null);
    User.create.mockResolvedValue(userDoc());
    User.findById.mockReturnValue(mockSelect(null));

    const error = await expectError(registerUser, request(), mockResponse());

    expect(error.statusCode).toBe(500);
  });

  it("never returns the password or token fields", async () => {
    User.findOne.mockResolvedValue(null);
    User.create.mockResolvedValue(userDoc());
    const select = vi.fn().mockResolvedValue({ _id: userId });
    User.findById.mockReturnValue({ select });

    await runHandler(registerUser, request(), mockResponse());

    expect(select).toHaveBeenCalledWith(
      "-password -refreshToken -emailVerificationToken -emailVerificationExpiry",
    );
  });
});

describe("login", () => {
  const request = (body) =>
    mockRequest({
      body: { email: "anoop@example.com", password: "secret", ...body },
    });

  it("sets both token cookies and returns the sanitized user", async () => {
    const user = userDoc();
    User.findOne.mockResolvedValue(user);
    // findById is awaited directly when generating tokens and chained with
    // .select() when reading the sanitized user back
    User.findById.mockImplementation(() => {
      const query = Promise.resolve(user);
      query.select = vi
        .fn()
        .mockResolvedValue({ _id: userId, username: "anoop" });
      return query;
    });
    const res = mockResponse();

    const error = await runHandler(login, request(), res);

    expect(error).toBeNull();
    expect(res.cookie).toHaveBeenCalledWith(
      "accessToken",
      "access-token",
      expect.objectContaining({ httpOnly: true }),
    );
    expect(res.cookie).toHaveBeenCalledWith(
      "refreshToken",
      "refresh-token",
      expect.objectContaining({ httpOnly: true }),
    );
    expect(lastJson(res).data.accessToken).toBe("access-token");
    expect(user.refreshToken).toBe("refresh-token");
  });

  it("400s when the email is missing", async () => {
    const error = await expectError(
      login,
      mockRequest({ body: { password: "secret" } }),
      mockResponse(),
    );

    expect(error.statusCode).toBe(400);
    expect(error.message).toBe("Email is required");
  });

  it("400s for an unknown email", async () => {
    User.findOne.mockResolvedValue(null);

    const error = await expectError(login, request(), mockResponse());

    expect(error.statusCode).toBe(400);
    expect(error.message).toBe("User does not exists");
  });

  it("400s for a wrong password", async () => {
    User.findOne.mockResolvedValue(
      userDoc({ isPasswordCorrect: vi.fn().mockResolvedValue(false) }),
    );

    const error = await expectError(login, request(), mockResponse());

    expect(error.statusCode).toBe(400);
    expect(error.message).toBe("Invalid credentials");
  });

  it("500s when token generation fails", async () => {
    const user = userDoc({
      generateAccessToken: vi.fn(() => {
        throw new Error("jwt down");
      }),
    });
    User.findOne.mockResolvedValue(user);
    User.findById.mockResolvedValue(user);
    vi.spyOn(console, "error").mockImplementation(() => {});

    const error = await expectError(login, request(), mockResponse());

    expect(error.statusCode).toBe(500);
    expect(error.message).toBe(
      "Something went wrong in generating access token",
    );
    console.error.mockRestore();
  });
});

describe("logoutUser", () => {
  it("clears the refresh token and both cookies", async () => {
    User.findByIdAndUpdate.mockResolvedValue({});
    const res = mockResponse();

    await runHandler(logoutUser, mockRequest({ user: { _id: userId } }), res);

    expect(User.findByIdAndUpdate).toHaveBeenCalledWith(
      userId,
      { $set: { refreshToken: "" } },
      { new: true },
    );
    expect(res.clearCookie).toHaveBeenCalledWith(
      "accessToken",
      expect.any(Object),
    );
    expect(res.clearCookie).toHaveBeenCalledWith(
      "refreshToken",
      expect.any(Object),
    );
    expect(lastJson(res).message).toBe("User logged out");
  });
});

describe("getCurrentUser", () => {
  it("echoes the authenticated user", async () => {
    const res = mockResponse();
    const user = { _id: userId, username: "anoop" };

    await runHandler(getCurrentUser, mockRequest({ user }), res);

    expect(lastJson(res).data).toBe(user);
  });
});

describe("verifyEmail", () => {
  it("marks the email verified and clears the token", async () => {
    const user = userDoc();
    User.findOne.mockResolvedValue(user);
    const res = mockResponse();

    await runHandler(
      verifyEmail,
      mockRequest({ params: { verificationToken: "plain-token" } }),
      res,
    );

    expect(User.findOne).toHaveBeenCalledWith({
      emailVerificationToken: sha256("plain-token"),
      emailVerificationExpiry: { $gt: expect.any(Number) },
    });
    expect(user.isEmailVerified).toBe(true);
    expect(user.emailVerificationToken).toBeUndefined();
    expect(lastJson(res).data).toEqual({ isEmailVerified: true });
  });

  it("400s for an expired or unknown token", async () => {
    User.findOne.mockResolvedValue(null);

    const error = await expectError(
      verifyEmail,
      mockRequest({ params: { verificationToken: "plain-token" } }),
      mockResponse(),
    );

    expect(error.statusCode).toBe(400);
    expect(error.message).toBe("Token is  invalid");
  });

  it("400s when no token is supplied", async () => {
    const error = await expectError(
      verifyEmail,
      mockRequest({ params: {} }),
      mockResponse(),
    );

    expect(error.statusCode).toBe(400);
    expect(error.message).toBe("Email verification token is missing");
  });
});

describe("resendEmailVerification", () => {
  const request = () =>
    mockRequest({
      user: { _id: userId },
      headers: { host: "localhost:8000" },
    });

  it("issues a new token and re-sends the email", async () => {
    const user = userDoc();
    User.findById.mockResolvedValue(user);
    const res = mockResponse();

    await runHandler(resendEmailVerification, request(), res);

    expect(user.emailVerificationToken).toBe(sha256("plain-token"));
    expect(sendEmail).toHaveBeenCalled();
    expect(lastJson(res).message).toBe(
      "Verification email has been sent on your email",
    );
  });

  it("404s when the user is gone", async () => {
    User.findById.mockResolvedValue(null);

    const error = await expectError(
      resendEmailVerification,
      request(),
      mockResponse(),
    );

    expect(error.statusCode).toBe(404);
  });

  it("409s when the email is already verified", async () => {
    User.findById.mockResolvedValue(userDoc({ isEmailVerified: true }));

    const error = await expectError(
      resendEmailVerification,
      request(),
      mockResponse(),
    );

    expect(error.statusCode).toBe(409);
    expect(error.message).toBe("User already verified");
    expect(sendEmail).not.toHaveBeenCalled();
  });
});

describe("refreshAccessToken", () => {
  const validRefreshToken = jwt.sign(
    { _id: userId.toString() },
    process.env.REFRESH_TOKEN_SECRET,
    { expiresIn: "10d" },
  );

  it("rotates both tokens when the refresh token matches", async () => {
    const user = userDoc({ refreshToken: validRefreshToken });
    User.findById.mockResolvedValue(user);
    const res = mockResponse();

    const error = await runHandler(
      refreshAccessToken,
      mockRequest({ cookies: { refreshToken: validRefreshToken } }),
      res,
    );

    expect(error).toBeNull();
    expect(res.cookie).toHaveBeenCalledWith(
      "accessToken",
      "access-token",
      expect.any(Object),
    );
    expect(lastJson(res).data).toEqual({
      accessToken: "access-token",
      refreshToken: "refresh-token",
    });
  });

  it("accepts the refresh token from the body", async () => {
    const user = userDoc({ refreshToken: validRefreshToken });
    User.findById.mockResolvedValue(user);
    const res = mockResponse();

    const error = await runHandler(
      refreshAccessToken,
      mockRequest({ body: { refreshToken: validRefreshToken } }),
      res,
    );

    expect(error).toBeNull();
  });

  it("401s when no refresh token is supplied", async () => {
    const error = await expectError(
      refreshAccessToken,
      mockRequest(),
      mockResponse(),
    );

    expect(error.statusCode).toBe(401);
    expect(error.message).toBe("Unauthorized access");
  });

  it("401s for a token signed with the wrong secret", async () => {
    const error = await expectError(
      refreshAccessToken,
      mockRequest({ cookies: { refreshToken: jwt.sign({}, "nope") } }),
      mockResponse(),
    );

    expect(error.statusCode).toBe(401);
    expect(error.message).toBe("Invalid refresh token");
  });

  it("401s when the stored refresh token differs", async () => {
    User.findById.mockResolvedValue(userDoc({ refreshToken: "stale" }));

    const error = await expectError(
      refreshAccessToken,
      mockRequest({ cookies: { refreshToken: validRefreshToken } }),
      mockResponse(),
    );

    expect(error.statusCode).toBe(401);
  });

  it("401s when the user no longer exists", async () => {
    User.findById.mockResolvedValue(null);

    const error = await expectError(
      refreshAccessToken,
      mockRequest({ cookies: { refreshToken: validRefreshToken } }),
      mockResponse(),
    );

    expect(error.statusCode).toBe(401);
  });
});

describe("forgotPasswordRequest", () => {
  it("stores a reset token and emails the redirect url", async () => {
    const user = userDoc();
    User.findOne.mockResolvedValue(user);
    const res = mockResponse();

    await runHandler(
      forgotPasswordRequest,
      mockRequest({ body: { email: "anoop@example.com" } }),
      res,
    );

    expect(user.forgotPasswordToken).toBe(sha256("plain-token"));
    expect(forgotPasswordMailgenContent).toHaveBeenCalledWith(
      "anoop",
      `${process.env.FORGOT_PASSWORD_REDIRECT_URL}/plain-token`,
    );
    expect(lastJson(res).message).toBe(
      "Password reset mail has been sent on your mail id",
    );
  });

  it("404s for an unknown email", async () => {
    User.findOne.mockResolvedValue(null);

    const error = await expectError(
      forgotPasswordRequest,
      mockRequest({ body: { email: "ghost@example.com" } }),
      mockResponse(),
    );

    expect(error.statusCode).toBe(404);
    expect(sendEmail).not.toHaveBeenCalled();
  });
});

describe("resetForgotPassword", () => {
  const request = () =>
    mockRequest({
      params: { resetToken: "plain-token" },
      body: { newPassword: "brand-new" },
    });

  it("sets the new password and clears the reset token", async () => {
    const user = userDoc();
    User.findOne.mockResolvedValue(user);
    const res = mockResponse();

    await runHandler(resetForgotPassword, request(), res);

    expect(User.findOne).toHaveBeenCalledWith({
      forgotPasswordToken: sha256("plain-token"),
      forgotPasswordExpiry: { $gt: expect.any(Number) },
    });
    expect(user.password).toBe("brand-new");
    expect(user.forgotPasswordToken).toBeUndefined();
    expect(lastJson(res).message).toBe("Password reset successfully");
  });

  it("rejects an invalid or expired reset token", async () => {
    User.findOne.mockResolvedValue(null);

    const error = await expectError(
      resetForgotPassword,
      request(),
      mockResponse(),
    );

    expect(error.statusCode).toBe(489);
    expect(error.message).toBe("Token is invalid or expired");
  });
});

describe("changePassword", () => {
  const request = () =>
    mockRequest({
      user: { _id: userId },
      body: { oldPassword: "secret", newPassword: "brand-new" },
    });

  it("replaces the password when the old one matches", async () => {
    const user = userDoc();
    User.findById.mockResolvedValue(user);
    const res = mockResponse();

    await runHandler(changePassword, request(), res);

    expect(user.isPasswordCorrect).toHaveBeenCalledWith("secret");
    expect(user.password).toBe("brand-new");
    expect(lastJson(res).message).toBe("Password changed successfully");
  });

  it("404s when the user is gone", async () => {
    User.findById.mockResolvedValue(null);

    const error = await expectError(changePassword, request(), mockResponse());

    expect(error.statusCode).toBe(404);
  });

  it("401s when the old password is wrong", async () => {
    const user = userDoc({
      isPasswordCorrect: vi.fn().mockResolvedValue(false),
    });
    User.findById.mockResolvedValue(user);

    const error = await expectError(changePassword, request(), mockResponse());

    expect(error.statusCode).toBe(401);
    expect(error.message).toBe("Invalid old password");
    expect(user.save).not.toHaveBeenCalled();
  });
});
