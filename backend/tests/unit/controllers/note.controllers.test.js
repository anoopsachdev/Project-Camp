import { beforeEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";

vi.mock("../../../src/models/project.models.js", () => ({
  Project: { findById: vi.fn() },
}));
vi.mock("../../../src/models/note.models.js", () => ({
  ProjectNote: {
    find: vi.fn(),
    create: vi.fn(),
    findById: vi.fn(),
    findByIdAndUpdate: vi.fn(),
    findByIdAndDelete: vi.fn(),
  },
}));

const { Project } = await import("../../../src/models/project.models.js");
const { ProjectNote } = await import("../../../src/models/note.models.js");
const { createNote, deleteNote, getNoteById, getNotes, updateNote } =
  await import("../../../src/controllers/note.controllers.js");
const { expectError, lastJson, mockRequest, mockResponse, runHandler } =
  await import("../../helpers/mock-req-res.js");

const projectId = new mongoose.Types.ObjectId().toString();
const noteId = new mongoose.Types.ObjectId().toString();
const userId = new mongoose.Types.ObjectId();

beforeEach(() => {
  vi.clearAllMocks();
});

describe("getNotes", () => {
  it("returns the project notes newest first with the author populated", async () => {
    const notes = [{ content: "note" }];
    Project.findById.mockResolvedValue({ _id: projectId });
    const sort = vi.fn().mockResolvedValue(notes);
    const populate = vi.fn(() => ({ sort }));
    ProjectNote.find.mockReturnValue({ populate });
    const res = mockResponse();

    const error = await runHandler(
      getNotes,
      mockRequest({ params: { projectId } }),
      res,
    );

    expect(error).toBeNull();
    expect(populate).toHaveBeenCalledWith(
      "createdBy",
      "username fullName avatar",
    );
    expect(sort).toHaveBeenCalledWith({ createdAt: -1 });
    expect(lastJson(res).data).toBe(notes);
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it("404s when the project does not exist", async () => {
    Project.findById.mockResolvedValue(null);

    const error = await expectError(
      getNotes,
      mockRequest({ params: { projectId } }),
      mockResponse(),
    );

    expect(error.statusCode).toBe(404);
    expect(error.message).toBe("Project not found");
    expect(ProjectNote.find).not.toHaveBeenCalled();
  });
});

describe("createNote", () => {
  it("creates the note for the project and the current user", async () => {
    Project.findById.mockResolvedValue({ _id: projectId });
    const created = { _id: noteId, content: "Sprint notes" };
    ProjectNote.create.mockResolvedValue(created);
    const res = mockResponse();

    const error = await runHandler(
      createNote,
      mockRequest({
        params: { projectId },
        body: { content: "Sprint notes" },
        user: { _id: userId },
      }),
      res,
    );

    expect(error).toBeNull();
    expect(ProjectNote.create).toHaveBeenCalledWith({
      project: expect.any(mongoose.Types.ObjectId),
      content: "Sprint notes",
      createdBy: expect.any(mongoose.Types.ObjectId),
    });
    expect(res.status).toHaveBeenCalledWith(201);
    expect(lastJson(res).data).toBe(created);
  });

  it("404s when the project does not exist", async () => {
    Project.findById.mockResolvedValue(null);

    const error = await expectError(
      createNote,
      mockRequest({
        params: { projectId },
        body: { content: "x" },
        user: { _id: userId },
      }),
      mockResponse(),
    );

    expect(error.statusCode).toBe(404);
    expect(ProjectNote.create).not.toHaveBeenCalled();
  });
});

describe("getNoteById", () => {
  it("returns the note with its author", async () => {
    const note = { _id: noteId };
    ProjectNote.findById.mockReturnValue({
      populate: vi.fn().mockResolvedValue(note),
    });
    const res = mockResponse();

    await runHandler(getNoteById, mockRequest({ params: { noteId } }), res);

    expect(lastJson(res).data).toBe(note);
  });

  it("404s for an unknown note", async () => {
    ProjectNote.findById.mockReturnValue({
      populate: vi.fn().mockResolvedValue(null),
    });

    const error = await expectError(
      getNoteById,
      mockRequest({ params: { noteId } }),
      mockResponse(),
    );

    expect(error.statusCode).toBe(404);
    expect(error.message).toBe("Note not found");
  });
});

describe("updateNote", () => {
  it("updates the content and returns the new document", async () => {
    const updated = { _id: noteId, content: "updated" };
    ProjectNote.findByIdAndUpdate.mockResolvedValue(updated);
    const res = mockResponse();

    await runHandler(
      updateNote,
      mockRequest({ params: { noteId }, body: { content: "updated" } }),
      res,
    );

    expect(ProjectNote.findByIdAndUpdate).toHaveBeenCalledWith(
      noteId,
      { content: "updated" },
      { new: true },
    );
    expect(lastJson(res).message).toBe("Note updated successfully");
  });

  it("404s for an unknown note", async () => {
    ProjectNote.findByIdAndUpdate.mockResolvedValue(null);

    const error = await expectError(
      updateNote,
      mockRequest({ params: { noteId }, body: { content: "x" } }),
      mockResponse(),
    );

    expect(error.statusCode).toBe(404);
  });
});

describe("deleteNote", () => {
  it("deletes the note and echoes it back", async () => {
    const deleted = { _id: noteId };
    ProjectNote.findByIdAndDelete.mockResolvedValue(deleted);
    const res = mockResponse();

    await runHandler(deleteNote, mockRequest({ params: { noteId } }), res);

    expect(ProjectNote.findByIdAndDelete).toHaveBeenCalledWith(noteId);
    expect(lastJson(res).data).toBe(deleted);
  });

  it("404s for an unknown note", async () => {
    ProjectNote.findByIdAndDelete.mockResolvedValue(null);

    const error = await expectError(
      deleteNote,
      mockRequest({ params: { noteId } }),
      mockResponse(),
    );

    expect(error.statusCode).toBe(404);
  });
});
