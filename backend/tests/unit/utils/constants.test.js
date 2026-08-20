import { describe, expect, it } from "vitest";
import {
  AvailableTaskStatus,
  AvailableUserRole,
  TaskStatusEnum,
  UserRolesEnum,
} from "../../../src/utils/constants.js";

describe("constants", () => {
  it("exposes the three user roles", () => {
    expect(UserRolesEnum).toEqual({
      ADMIN: "admin",
      PROJECT_ADMIN: "project admin",
      MEMBER: "member",
    });
    expect(AvailableUserRole).toEqual(["admin", "project admin", "member"]);
  });

  it("exposes the kanban task statuses", () => {
    expect(TaskStatusEnum).toEqual({
      TODO: "todo",
      IN_PROGRESS: "in_progress",
      DONE: "done",
    });
    expect(AvailableTaskStatus).toEqual(["todo", "in_progress", "done"]);
  });
});
