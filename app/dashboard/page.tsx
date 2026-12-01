"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { STATUS_DOT, STATUS_LABEL, STATUS_ORDER } from "@/lib/status";
import Logo from "@/components/logo";
import TaskCard from "@/components/task-card";
import type { Task, TaskStatus } from "@/types/task";

const inputClass =
  "w-full rounded-md border border-line bg-surface px-3 py-2 text-ink placeholder:text-muted/70";

export default function DashboardPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [email, setEmail] = useState<string | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [adding, setAdding] = useState(false);

  async function loadTasks() {
    const { data, error } = await supabase
      .from("tasks")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) setError(error.message);
    else setTasks(data as Task[]);
    setLoading(false);
  }

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null));
    loadTasks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supabase]);

  async function createTask(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setError(null);
    setAdding(true);
    const { data, error } = await supabase
      .from("tasks")
      .insert({ title: title.trim(), description: description.trim() || null })
      .select()
      .single();
    setAdding(false);
    if (error) return setError(error.message);
    setTasks((prev) => [data as Task, ...prev]);
    setTitle("");
    setDescription("");
  }

  async function moveTask(id: string, status: TaskStatus) {
    setError(null);
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
    const { error } = await supabase.from("tasks").update({ status }).eq("id", id);
    if (error) {
      setError(error.message);
      loadTasks();
    }
  }

  async function saveTask(id: string, newTitle: string, newDescription: string) {
    setError(null);
    const { data, error } = await supabase
      .from("tasks")
      .update({ title: newTitle, description: newDescription || null })
      .eq("id", id)
      .select()
      .single();
    if (error) {
      setError(error.message);
      return false;
    }
    setTasks((prev) => prev.map((t) => (t.id === id ? (data as Task) : t)));
    return true;
  }

  async function deleteTask(id: string) {
    setError(null);
    const { error } = await supabase.from("tasks").delete().eq("id", id);
    if (error) return setError(error.message);
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }

  async function logout() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const doneCount = tasks.filter((t) => t.status === "done").length;
  const percent = tasks.length === 0 ? 0 : Math.round((doneCount / tasks.length) * 100);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16">
      <header className="flex items-center justify-between py-5">
        <div className="flex items-center gap-2 text-lg font-bold tracking-tight text-brand">
          <Logo className="h-6 w-6" />
          TaskFlow
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-muted sm:inline">{email}</span>
          <button
            onClick={logout}
            className="rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-todo-soft"
          >
            Log out
          </button>
        </div>
      </header>

      <main>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="text-3xl font-extrabold tracking-tight text-ink">Your tasks</h1>
          {tasks.length > 0 && (
            <div className="w-full max-w-xs">
              <p className="text-sm font-semibold text-ink">
                {doneCount} of {tasks.length} done
              </p>
              <div
                role="progressbar"
                aria-label="Tasks done"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent}
                className="mt-1 h-2 overflow-hidden rounded-full bg-line"
              >
                <div className="h-full rounded-full bg-done" style={{ width: `${percent}%` }} />
              </div>
            </div>
          )}
        </div>

        <form
          onSubmit={createTask}
          className="mt-6 grid gap-3 rounded-xl border border-line bg-surface p-4 md:grid-cols-[1fr_1.4fr_auto]"
        >
          <div>
            <label htmlFor="new-title" className="sr-only">Task title</label>
            <input
              id="new-title"
              required
              placeholder="What needs doing?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="new-description" className="sr-only">Description</label>
            <input
              id="new-description"
              placeholder="Add details (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={inputClass}
            />
          </div>
          <button
            disabled={adding}
            className="rounded-md bg-brand px-5 py-2 font-semibold text-white hover:bg-brand-strong disabled:opacity-60"
          >
            {adding ? "Adding..." : "Add task"}
          </button>
        </form>

        {error && (
          <p role="alert" className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}

        {loading && <p className="mt-8 text-muted">Loading your tasks...</p>}

        {!loading && tasks.length === 0 && (
          <div className="mt-8 rounded-xl border border-dashed border-line p-10 text-center">
            <p className="font-semibold text-ink">No tasks yet</p>
            <p className="mt-1 text-muted">Add your first task above to start your board.</p>
          </div>
        )}

        {!loading && tasks.length > 0 && (
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {STATUS_ORDER.map((status) => {
              const column = tasks.filter((t) => t.status === status);
              return (
                <section
                  key={status}
                  aria-labelledby={`col-${status}`}
                  className="rounded-xl border border-line bg-white/60 p-3"
                >
                  <h2
                    id={`col-${status}`}
                    className="flex items-center gap-2 px-1 pb-3 text-sm font-bold text-ink"
                  >
                    <span className={`h-2.5 w-2.5 rounded-full ${STATUS_DOT[status]}`} />
                    {STATUS_LABEL[status]}
                    <span className="font-semibold text-muted">{column.length}</span>
                  </h2>
                  {column.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-line p-4 text-center text-sm text-muted">
                      Nothing here yet
                    </p>
                  ) : (
                    <ul className="space-y-3">
                      {column.map((task) => (
                        <TaskCard
                          key={task.id}
                          task={task}
                          onMove={moveTask}
                          onSave={saveTask}
                          onDelete={deleteTask}
                        />
                      ))}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
