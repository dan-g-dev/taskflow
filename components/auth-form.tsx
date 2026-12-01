"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import Logo from "@/components/logo";

type Mode = "login" | "register";

interface AuthFormProps {
  mode: Mode;
}

const COPY = {
  login: {
    heading: "Welcome back",
    intro: "Log in to see your tasks.",
    button: "Log in",
    busy: "Logging in...",
    altText: "New to TaskFlow?",
    altLink: "Create an account",
    altHref: "/register",
    autoComplete: "current-password",
  },
  register: {
    heading: "Create your account",
    intro: "Start tracking your tasks in a minute.",
    button: "Create account",
    busy: "Creating account...",
    altText: "Already have an account?",
    altLink: "Log in",
    altHref: "/login",
    autoComplete: "new-password",
  },
} as const;

const inputClass =
  "mt-1 w-full rounded-md border border-line bg-surface px-3 py-2 text-ink placeholder:text-muted/70";

export default function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const supabase = createClient();
  const copy = COPY[mode];

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);

    if (mode === "register") {
      const { data, error } = await supabase.auth.signUp({ email, password });
      setLoading(false);
      if (error) return setError(error.message);
      // No session means the project requires email confirmation first.
      if (!data.session) {
        return setNotice("Check your email and confirm your address, then log in.");
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setLoading(false);
      if (error) return setError(error.message);
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <main className="grid min-h-screen md:grid-cols-[1fr_1.1fr]">
      <aside className="hidden flex-col justify-between bg-brand p-12 text-white md:flex">
        <div className="flex items-center gap-2 text-lg font-bold tracking-tight">
          <Logo className="h-6 w-6" />
          TaskFlow
        </div>
        <div>
          <h2 className="max-w-sm text-4xl font-extrabold leading-tight tracking-tight">
            Move work from to do to done.
          </h2>
          <p className="mt-4 max-w-sm text-white/80">
            Your tasks, their status and your progress, all in one place.
          </p>
          <div aria-hidden="true" className="mt-10 grid max-w-xs grid-cols-3 gap-3">
            {[3, 2, 1].map((count, i) => (
              <div key={i} className="space-y-2">
                {Array.from({ length: count }).map((_, j) => (
                  <div key={j} className="h-9 rounded-md bg-white/15" />
                ))}
              </div>
            ))}
          </div>
        </div>
        <p className="text-sm text-white/60"> </p>
      </aside>

      <section className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2 text-lg font-bold tracking-tight text-brand md:hidden">
            <Logo className="h-6 w-6" />
            TaskFlow
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight text-ink">{copy.heading}</h1>
          <p className="mt-1 text-muted">{copy.intro}</p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="email" className="text-sm font-semibold text-ink">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="password" className="text-sm font-semibold text-ink">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={6}
                autoComplete={copy.autoComplete}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
              />
              {mode === "register" && (
                <p className="mt-1 text-sm text-muted">Use at least 6 characters.</p>
              )}
            </div>

            {error && (
              <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-danger">
                {error}
              </p>
            )}
            {notice && (
              <p role="status" className="rounded-md bg-done-soft px-3 py-2 text-sm text-done">
                {notice}
              </p>
            )}

            <button
              disabled={loading}
              className="w-full rounded-md bg-brand px-4 py-2.5 font-semibold text-white hover:bg-brand-strong disabled:opacity-60"
            >
              {loading ? copy.busy : copy.button}
            </button>
          </form>

          <p className="mt-6 text-sm text-muted">
            {copy.altText}{" "}
            <Link href={copy.altHref} className="font-semibold text-brand underline">
              {copy.altLink}
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
