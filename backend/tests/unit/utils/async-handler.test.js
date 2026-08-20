import { describe, expect, it, vi } from "vitest";
import { asyncHandler } from "../../../src/utils/async-handler.js";

describe("asyncHandler", () => {
  it("passes req, res and next through to the wrapped handler", async () => {
    const handler = vi.fn(async () => "ok");
    const req = {};
    const res = {};
    const next = vi.fn();

    await asyncHandler(handler)(req, res, next);

    expect(handler).toHaveBeenCalledWith(req, res, next);
    expect(next).not.toHaveBeenCalled();
  });

  it("forwards rejected promises to next", async () => {
    const error = new Error("boom");
    const next = vi.fn();

    await asyncHandler(async () => {
      throw error;
    })({}, {}, next);

    expect(next).toHaveBeenCalledWith(error);
  });

  it("propagates synchronous throws instead of calling next", () => {
    const error = new Error("sync boom");
    const next = vi.fn();
    const wrapped = asyncHandler(() => {
      throw error;
    });

    expect(() => wrapped({}, {}, next)).toThrow(error);
    expect(next).not.toHaveBeenCalled();
  });

  it("supports non-promise return values", async () => {
    const next = vi.fn();
    await asyncHandler(() => 42)({}, {}, next);
    expect(next).not.toHaveBeenCalled();
  });
});
