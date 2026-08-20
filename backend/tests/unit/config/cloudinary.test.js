import { beforeEach, describe, expect, it, vi } from "vitest";

const uploadStreamEnd = vi.fn();
const uploadStream = vi.fn();
const destroy = vi.fn();

vi.mock("cloudinary", () => ({
  v2: {
    config: vi.fn(),
    uploader: {
      upload_stream: (...args) => uploadStream(...args),
      destroy: (...args) => destroy(...args),
    },
  },
}));

const {
  uploadToCloudinary,
  deleteFromCloudinary,
  getPublicIdFromUrl,
  default: cloudinary,
} = await import("../../../src/config/cloudinary.js");

describe("cloudinary config", () => {
  it("configures the SDK from the environment", () => {
    expect(cloudinary.config).toHaveBeenCalledWith({
      cloud_name: "test-cloud",
      api_key: "test-key",
      api_secret: "test-secret",
    });
  });
});

describe("uploadToCloudinary", () => {
  beforeEach(() => {
    uploadStream.mockReset();
    uploadStreamEnd.mockReset();
  });

  const stubUpload = (behaviour) => {
    uploadStream.mockImplementation((options, callback) => {
      uploadStreamEnd.mockImplementation(() => behaviour(callback));
      return { end: uploadStreamEnd, options };
    });
  };

  it("uploads the buffer as a raw resource and resolves with the result", async () => {
    const result = { secure_url: "https://cdn/spec.pdf", public_id: "spec" };
    stubUpload((callback) => callback(null, result));
    const buffer = Buffer.from("pdf-bytes");

    await expect(
      uploadToCloudinary(buffer, "spec.pdf", "project-camp/attachments"),
    ).resolves.toBe(result);

    const options = uploadStream.mock.calls[0][0];
    expect(options.folder).toBe("project-camp/attachments");
    expect(options.resource_type).toBe("raw");
    expect(options.public_id).toMatch(/^\d+-spec$/);
    expect(uploadStreamEnd).toHaveBeenCalledWith(buffer);
  });

  it("defaults the folder to attachments", async () => {
    stubUpload((callback) => callback(null, {}));

    await uploadToCloudinary(Buffer.from(""), "notes.txt");

    expect(uploadStream.mock.calls[0][0].folder).toBe("attachments");
  });

  it("rejects when Cloudinary reports an error", async () => {
    const failure = new Error("upload failed");
    stubUpload((callback) => callback(failure));

    await expect(uploadToCloudinary(Buffer.from(""), "spec.pdf")).rejects.toBe(
      failure,
    );
  });
});

describe("deleteFromCloudinary", () => {
  it("destroys the asset by public id", async () => {
    destroy.mockResolvedValue({ result: "ok" });

    await expect(deleteFromCloudinary("attachments/spec")).resolves.toEqual({
      result: "ok",
    });
    expect(destroy).toHaveBeenCalledWith("attachments/spec", {
      resource_type: "auto",
    });
  });
});

describe("getPublicIdFromUrl", () => {
  it("extracts the public id from a versioned url", () => {
    expect(
      getPublicIdFromUrl(
        "https://res.cloudinary.com/demo/raw/upload/v1712345678/attachments/spec.pdf",
      ),
    ).toBe("attachments/spec");
  });

  it("extracts the public id from an unversioned url", () => {
    expect(
      getPublicIdFromUrl(
        "https://res.cloudinary.com/demo/raw/upload/attachments/spec.pdf",
      ),
    ).toBe("attachments/spec");
  });

  it.each([
    [null],
    [undefined],
    [""],
    ["/images/local-file.pdf"],
    ["https://example.com/upload/v1/spec.pdf"],
  ])("returns null for non-Cloudinary url %s", (url) => {
    expect(getPublicIdFromUrl(url)).toBeNull();
  });
});
