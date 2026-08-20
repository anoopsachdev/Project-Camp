import { describe, expect, it } from "vitest";
import { validationResult } from "express-validator";
import mongoose from "mongoose";
import {
  addMembertoProjectValidator,
  createProjectValidator,
  createSubTaskValidator,
  createTaskValidator,
  mongoIdPathVariableValidator,
  updateSubTaskValidator,
  updateTaskValidator,
  userChangeCurrentPasswordValidator,
  userForgotPasswordValidator,
  userLoginValidator,
  userRegisterValidator,
  userResetForgotPasswordValidator,
} from "../../../src/validators/index.js";
import { mockRequest } from "../../helpers/mock-req-res.js";

/** Runs a validator chain and returns { errors, req } where errors maps field -> message. */
const runValidator = async (validatorFactory, reqOverrides) => {
  const req = mockRequest(reqOverrides);
  for (const validation of validatorFactory) {
    await validation.run(req);
  }
  const errors = {};
  for (const error of validationResult(req).array()) {
    // keep the first failure per field, which is the one the API reports first
    errors[error.path] ??= error.msg;
  }
  return { errors, req };
};

describe("userRegisterValidator", () => {
  it("accepts a valid registration payload", async () => {
    const { errors } = await runValidator(userRegisterValidator(), {
      body: {
        email: "user@example.com",
        username: "anoop",
        password: "secret",
        fullName: " Anoop Singh ",
      },
    });

    expect(errors).toEqual({});
  });

  it("reports every missing or malformed field", async () => {
    const { errors } = await runValidator(userRegisterValidator(), {
      body: { email: "not-an-email", username: "AB", password: "" },
    });

    expect(errors.email).toBe("Email is invalid");
    expect(errors.username).toBe("Username must be in lower case");
    expect(errors.password).toBe("Password is required");
  });

  it("rejects a username shorter than 3 characters", async () => {
    const { errors } = await runValidator(userRegisterValidator(), {
      body: { email: "user@example.com", username: "ab", password: "secret" },
    });

    expect(errors.username).toBe("Username must be at least 3 characters long");
  });

  it("reports a missing email", async () => {
    const { errors } = await runValidator(userRegisterValidator(), {
      body: { email: "", username: "anoop", password: "secret" },
    });

    expect(errors.email).toBe("Email is required");
  });

  it("trims the sanitized values", async () => {
    const { req } = await runValidator(userRegisterValidator(), {
      body: {
        email: "  user@example.com  ",
        username: "  anoop  ",
        password: "  secret  ",
        fullName: "  Anoop  ",
      },
    });

    expect(req.body.email).toBe("user@example.com");
    expect(req.body.username).toBe("anoop");
    expect(req.body.fullName).toBe("Anoop");
  });
});

describe("userLoginValidator", () => {
  it("accepts an email and password", async () => {
    const { errors } = await runValidator(userLoginValidator(), {
      body: { email: "user@example.com", password: "secret" },
    });

    expect(errors).toEqual({});
  });

  it("requires a password", async () => {
    const { errors } = await runValidator(userLoginValidator(), {
      body: { email: "user@example.com" },
    });

    expect(errors.password).toBe("Password is required");
  });

  it("rejects a malformed email", async () => {
    const { errors } = await runValidator(userLoginValidator(), {
      body: { email: "nope", password: "secret" },
    });

    expect(errors.email).toBe("Email is invalid");
  });
});

describe("password validators", () => {
  it("requires both old and new password when changing password", async () => {
    const { errors } = await runValidator(
      userChangeCurrentPasswordValidator(),
      { body: {} },
    );

    expect(errors.oldPassword).toBe("Old password is required");
    expect(errors.newPassword).toBe("New password is required");
  });

  it("requires a valid email for a forgot password request", async () => {
    const missing = await runValidator(userForgotPasswordValidator(), {
      body: { email: "" },
    });
    const malformed = await runValidator(userForgotPasswordValidator(), {
      body: { email: "nope" },
    });

    expect(missing.errors.email).toBe("Email is required");
    expect(malformed.errors.email).toBe("Email is invalid");
  });

  it("requires a new password when resetting a forgotten password", async () => {
    const { errors } = await runValidator(userResetForgotPasswordValidator(), {
      body: {},
    });

    expect(errors.newPassword).toBe("New password is required");
  });
});

describe("project validators", () => {
  it("requires a project name", async () => {
    const { errors } = await runValidator(createProjectValidator(), {
      body: { name: "   " },
    });

    expect(errors.name).toBe("Project name is required");
  });

  it("accepts a project with only a name", async () => {
    const { errors } = await runValidator(createProjectValidator(), {
      body: { name: "Project Camp" },
    });

    expect(errors).toEqual({});
  });

  it("accepts a known role when adding a member", async () => {
    const { errors } = await runValidator(addMembertoProjectValidator(), {
      body: { email: "user@example.com", role: "project admin" },
    });

    expect(errors).toEqual({});
  });

  it("rejects an unknown role when adding a member", async () => {
    const { errors } = await runValidator(addMembertoProjectValidator(), {
      body: { email: "user@example.com", role: "owner" },
    });

    expect(errors.role).toBe("Invalid role");
  });

  it("requires a valid email when adding a member", async () => {
    const { errors } = await runValidator(addMembertoProjectValidator(), {
      body: { email: "nope" },
    });

    expect(errors.email).toBe("Valid email is required");
  });
});

describe("mongoIdPathVariableValidator", () => {
  it("accepts a valid ObjectId", async () => {
    const { errors } = await runValidator(
      mongoIdPathVariableValidator("projectId"),
      { params: { projectId: new mongoose.Types.ObjectId().toString() } },
    );

    expect(errors).toEqual({});
  });

  it("rejects a non ObjectId path variable", async () => {
    const { errors } = await runValidator(
      mongoIdPathVariableValidator("projectId"),
      { params: { projectId: "123" } },
    );

    expect(errors.projectId).toBe("Invalid projectId");
  });
});

describe("task validators", () => {
  it("accepts a minimal task", async () => {
    const { errors } = await runValidator(createTaskValidator(), {
      body: { title: "Write tests" },
    });

    expect(errors).toEqual({});
  });

  it("requires a task title", async () => {
    const { errors } = await runValidator(createTaskValidator(), {
      body: { title: "  " },
    });

    expect(errors.title).toBe("Task title is required");
  });

  it("rejects an unknown status and a malformed assignee", async () => {
    const { errors } = await runValidator(createTaskValidator(), {
      body: { title: "Write tests", status: "archived", assignedTo: "nope" },
    });

    expect(errors.status).toBe("Invalid status");
    expect(errors.assignedTo).toBe("Invalid user ID");
  });

  it("allows partial updates but rejects an empty title", async () => {
    const partial = await runValidator(updateTaskValidator(), {
      body: { status: "done" },
    });
    const emptyTitle = await runValidator(updateTaskValidator(), {
      body: { title: "  " },
    });

    expect(partial.errors).toEqual({});
    expect(emptyTitle.errors.title).toBe("Task title cannot be empty");
  });
});

describe("subtask validators", () => {
  it("requires a subtask title on create", async () => {
    const { errors } = await runValidator(createSubTaskValidator(), {
      body: { title: "" },
    });

    expect(errors.title).toBe("Subtask title is required");
  });

  it("validates isCompleted as a boolean on update", async () => {
    const invalid = await runValidator(updateSubTaskValidator(), {
      body: { isCompleted: "maybe" },
    });
    const valid = await runValidator(updateSubTaskValidator(), {
      body: { isCompleted: true, title: "Done bit" },
    });

    expect(invalid.errors.isCompleted).toBe("isCompleted must be a boolean");
    expect(valid.errors).toEqual({});
  });
});
