import { describe, expect, it } from "vitest";
import { healthCheck } from "../../../src/controllers/healthcheck.controllers.js";
import {
  lastJson,
  mockRequest,
  mockResponse,
  runHandler,
} from "../../helpers/mock-req-res.js";

describe("healthCheck", () => {
  it("responds 200 with a running message", async () => {
    const res = mockResponse();

    const error = await runHandler(healthCheck, mockRequest(), res);

    expect(error).toBeNull();
    expect(res.status).toHaveBeenCalledWith(200);
    expect(lastJson(res)).toMatchObject({
      statusCode: 200,
      success: true,
      data: { message: "Server is running" },
    });
  });
});
