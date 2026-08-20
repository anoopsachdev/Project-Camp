import { describe, expect, it, vi } from "vitest";
import { body } from "express-validator";
import { validate } from "../../../src/middlewares/validator.middleware.js";
import { ApiError } from "../../../src/utils/api-error.js";
import { mockRequest, mockResponse } from "../../helpers/mock-req-res.js";

const runValidations = async (validations, req) => {
  for (const validation of validations) {
    await validation.run(req);
  }
};

describe("validate middleware", () => {
  it("calls next when there are no validation errors", async () => {
    const req = mockRequest({ body: { email: "user@example.com" } });
    await runValidations([body("email").isEmail()], req);
    const next = vi.fn();

    validate(req, mockResponse(), next);

    expect(next).toHaveBeenCalledWith();
  });

  it("throws a 422 ApiError listing each invalid field", async () => {
    const req = mockRequest({ body: { email: "nope", password: "" } });
    await runValidations(
      [
        body("email").isEmail().withMessage("Email is invalid"),
        body("password").notEmpty().withMessage("Password is required"),
      ],
      req,
    );
    const next = vi.fn();

    let thrown;
    try {
      validate(req, mockResponse(), next);
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(ApiError);
    expect(thrown.statusCode).toBe(422);
    expect(thrown.message).toBe("Recieved data is not valid");
    expect(thrown.errors).toEqual([
      { email: "Email is invalid" },
      { password: "Password is required" },
    ]);
    expect(next).not.toHaveBeenCalled();
  });
});
