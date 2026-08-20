import { describe, expect, it } from "vitest";
import { ApiResponse } from "../../../src/utils/api-response.js";

describe("ApiResponse", () => {
  it("defaults the message to Success", () => {
    const response = new ApiResponse(200, { id: 1 });

    expect(response.statusCode).toBe(200);
    expect(response.data).toEqual({ id: 1 });
    expect(response.message).toBe("Success");
  });

  it.each([
    [200, true],
    [201, true],
    [399, true],
    [400, false],
    [404, false],
    [500, false],
  ])("marks status %i as success=%s", (statusCode, success) => {
    expect(new ApiResponse(statusCode, null).success).toBe(success);
  });

  it("keeps a custom message", () => {
    expect(new ApiResponse(201, {}, "Created").message).toBe("Created");
  });
});
