import { describe, expect, it } from "vitest";
import { ApiError } from "../../../src/utils/api-error.js";

describe("ApiError", () => {
  it("is an Error subclass carrying the status code and message", () => {
    const error = new ApiError(404, "Project not found");

    expect(error).toBeInstanceOf(Error);
    expect(error.statusCode).toBe(404);
    expect(error.message).toBe("Project not found");
    expect(error.success).toBe(false);
    expect(error.data).toBeNull();
    expect(error.errors).toEqual([]);
  });

  it("defaults the message when none is provided", () => {
    expect(new ApiError(500).message).toBe("Something went wrong");
  });

  it("keeps the field errors it was constructed with", () => {
    const fieldErrors = [{ email: "Email is invalid" }];
    expect(new ApiError(422, "Invalid", fieldErrors).errors).toBe(fieldErrors);
  });

  it("uses the provided stack when given", () => {
    expect(new ApiError(400, "Bad", [], "custom stack").stack).toBe(
      "custom stack",
    );
  });

  it("captures a stack trace excluding its own constructor frame", () => {
    const error = new ApiError(400, "Bad");
    expect(error.stack).toContain("api-error.test.js");
    expect(error.stack).not.toContain("new ApiError");
  });
});
