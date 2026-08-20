export const TASK_STATUSES = [
  { value: "todo", label: "To Do", boardColor: "bg-gray-50" },
  { value: "in_progress", label: "In Progress", boardColor: "bg-blue-50" },
  { value: "done", label: "Done", boardColor: "bg-green-50" },
];

const TASK_STATUS_BADGE_CLASSES = {
  todo: "bg-gray-100 text-gray-700",
  in_progress: "bg-yellow-100 text-yellow-700",
  done: "bg-green-100 text-green-700",
};

export const getTaskStatusBadgeClass = (status) =>
  TASK_STATUS_BADGE_CLASSES[status] || TASK_STATUS_BADGE_CLASSES.todo;

export const getTaskStatusLabel = (status) =>
  status?.replace("_", " ") || "Todo";
