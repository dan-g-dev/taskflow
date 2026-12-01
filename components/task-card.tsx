"use client";

import { useState, type FormEvent } from "react";
import type { Task, TaskStatus } from "@/types/task";
import { STATUS_ACTIONS } from "@/lib/status";

interface TaskCardProps {
  task: Task;
  onMove: (id: string, status: TaskStatus) => void;
  onSave: (id: string, title: string, description: string) => Promise<boolean>;
  onDelete: (id: string) => void;
}

type Mode = "view" | "edit" | "confirm-delete";

const inputClass =
  "w-full rounded-md border border-line bg-surface px-2.5 py-1.5 text-sm text-ink";

export default function TaskCard({ task, onMove, onSave, onDelete }: TaskCardProps) {
  const [mode, setMode] = useState<Mode>("view");
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? "");
  const [saving, setSaving] = useState(false);

  function startEdit() {
    setTitle(task.title);
    setDescription(task.description ?? "");
    setMode("edit");
  }

  async function submitEdit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    const ok = await onSave(task.id, title.trim(), description.trim());
    setSaving(false);
    if (ok) setMode("view");
  }

  if (mode === "edit") {
    return (
      <li className="rounded-lg border border-brand bg-surface p-3">
        <form onSubmit={submitEdit} className="space-y-2">
          <label className="sr-only" htmlFor={`title-${task.id}`}>Title</label>
          <input
            id={`title-${task.id}`}
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={inputClass}
          />
          <label className="sr-only" htmlFor={`desc-${task.id}`}>Description</label>
          <textarea
            id={`desc-${task.id}`}
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={inputClass}
          />
          <div className="flex gap-2">
            <button
              disabled={saving}
              className="rounded-md bg-brand px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-strong disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save changes"}
            </button>
            <button
              type="button"
              onClick={() => setMode("view")}
              className="rounded-md border border-line px-3 py-1.5 text-sm font-semibold text-ink hover:bg-todo-soft"
            >
              Cancel
            </button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className="rounded-lg border border-line bg-surface p-3">
      <h3 className="break-words font-semibold text-ink">{task.title}</h3>
      {task.description && (
        <p className="mt-1 break-words text-sm leading-relaxed text-muted">{task.description}</p>
      )}

      {mode === "confirm-delete" ? (
        <div className="mt-3 flex flex-wrap items-center gap-2" role="alert">
          <span className="text-sm font-semibold text-ink">Delete this task?</span>
          <button
            onClick={() => onDelete(task.id)}
            className="rounded-md bg-danger px-3 py-1 text-sm font-semibold text-white hover:opacity-90"
          >
            Delete task
          </button>
          <button
            onClick={() => setMode("view")}
            className="rounded-md border border-line px-3 py-1 text-sm font-semibold text-ink hover:bg-todo-soft"
          >
            Keep it
          </button>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {STATUS_ACTIONS[task.status].map((action) => (
            <button
              key={action.to}
              onClick={() => onMove(task.id, action.to)}
              className={
                action.primary
                  ? "rounded-md bg-brand px-3 py-1 text-sm font-semibold text-white hover:bg-brand-strong"
                  : "rounded-md border border-line px-3 py-1 text-sm font-semibold text-ink hover:bg-todo-soft"
              }
            >
              {action.label}
            </button>
          ))}
          <span className="ml-auto flex gap-3">
            <button onClick={startEdit} className="text-sm font-semibold text-brand underline">
              Edit
            </button>
            <button
              onClick={() => setMode("confirm-delete")}
              className="text-sm font-semibold text-danger underline"
            >
              Delete
            </button>
          </span>
        </div>
      )}
    </li>
  );
}
