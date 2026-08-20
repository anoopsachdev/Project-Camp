export const UserRolesEnum = {
    ADMIN: "admin",
    PROJECT_ADMIN: "project admin",
    MEMBER: "member"
}

export const AvailableUserRole = Object.values(UserRolesEnum) 
// ["admin", "project admin", "member"]

export const TaskStatusEnum = {
    TODO: "todo",
    IN_PROGRESS: "in_progress",
    DONE: "done"
}

export const AvailableTaskStatus = Object.values(TaskStatusEnum) 

export const PRIVATE_USER_FIELDS_SELECT =
  "-password -refreshToken -emailVerificationToken -emailVerificationExpiry";

export const PUBLIC_USER_PROJECTION = {
  _id: 1,
  username: 1,
  fullName: 1,
  avatar: 1,
};

export const PUBLIC_USER_POPULATE_FIELDS = "username fullName avatar";

export const ATTACHMENTS_FOLDER = "project-camp/attachments";
