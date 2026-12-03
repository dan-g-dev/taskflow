import Link from "next/link";

const features = [
  { title: "Boards", body: "Drag tasks across columns. Everyone sees the same state." },
  { title: "Roles", body: "Admins, managers and developers each get the access they need." },
  { title: "Activity", body: "A clear log of what changed, who changed it, and when." },
];

export function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <header className="mx-auto w-full max-w-5xl px-6 h-16 flex items-center justify-between">
        <span className="text-sm font-semibold tracking-tight">TaskFlow</span>
        <Link href="/app" className="text-sm text-slate-500 hover:text-slate-900 transition-colors">
          Sign in
        </Link>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-5xl px-6 pt-28 pb-24 sm:pt-40">
          <h1 className="max-w-2xl text-4xl sm:text-6xl font-semibold tracking-tight leading-[1.05]">
            Project management, without the noise.
          </h1>
          <p className="mt-6 max-w-md text-lg text-slate-500">
            Plan projects, assign work, and ship. Nothing else in the way.
          </p>
          <Link
            href="/app"
            className="mt-10 inline-flex h-11 items-center rounded-full bg-slate-900 px-6 text-sm font-medium text-white hover:bg-slate-700 transition-colors"
          >
            Get started
          </Link>
        </section>

        <section className="mx-auto max-w-5xl px-6 pb-32">
          <div className="grid gap-10 border-t border-slate-200 pt-10 sm:grid-cols-3">
            {features.map((f) => (
              <div key={f.title}>
                <h2 className="text-sm font-semibold">{f.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-500">{f.body}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="mx-auto w-full max-w-5xl px-6 h-16 flex items-center text-xs text-slate-400">
        © {new Date().getFullYear()} TaskFlow
      </footer>
    </div>
  );
}

export default LandingPage;
