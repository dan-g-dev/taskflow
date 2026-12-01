import type { TaskStatus } from "@/types/task";

export const STATUS_ORDER: TaskStatus[] = ["todo", "in_progress", "done"];

export const STATUS_LABEL: Record<TaskStatus, string> = {
  todo: "To do",
  in_progress: "In progress",
  done: "Done",
};

// Class names are written out in full so Tailwind can find them.
export const STATUS_DOT: Record<TaskStatus, string> = {
  todo: "bg-todo",
  in_progress: "bg-progress",
  done: "bg-done",
};

export interface StatusAction {
  label: string;
  to: TaskStatus;
  primary?: boolean;
}

// The buttons each task shows, depending on where it is on the board.
export const STATUS_ACTIONS: Record<TaskStatus, StatusAction[]> = {
  todo: [{ label: "Start", to: "in_progress", primary: true }],
  in_progress: [
    { label: "Complete", to: "done", primary: true },
    { label: "Move back", to: "todo" },
  ],
  done: [{ label: "Reopen", to: "todo" }],
};
