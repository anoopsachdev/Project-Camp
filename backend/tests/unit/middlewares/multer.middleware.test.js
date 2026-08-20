import { describe, expect, it } from "vitest";
import { upload } from "../../../src/middlewares/multer.middleware.js";

describe("upload middleware", () => {
  it("stores files in memory so they can be streamed to Cloudinary", () => {
    expect(upload.storage._handleFile).toBeTypeOf("function");
    expect(upload.storage.constructor.name).toBe("MemoryStorage");
  });

  it("limits uploads to 10MB", () => {
    expect(upload.limits.fileSize).toBe(10 * 1000 * 1000);
  });

  it("exposes the express middleware factories used by the routes", () => {
    expect(upload.single).toBeTypeOf("function");
    expect(upload.array).toBeTypeOf("function");
  });
});
