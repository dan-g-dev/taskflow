import Link from 'next/link';
import { HeroBoard } from './HeroBoard';

const roles = [
  { name: 'Admin', body: 'Sets up the workspace, invites people and controls who can see what.' },
  { name: 'Manager', body: 'Plans projects, assigns tasks and keeps the team on schedule.' },
  { name: 'Developer', body: 'Sees their own tasks, updates status and leaves comments.' },
];

function Mark() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden>
      <rect x="2" y="3" width="10" height="4" rx="2" fill="var(--accent)" />
      <rect x="6" y="9" width="14" height="4" rx="2" fill="var(--accent)" opacity="0.65" />
      <rect x="3" y="15" width="8" height="4" rx="2" fill="var(--accent)" opacity="0.35" />
    </svg>
  );
}

export function LandingPage() {
  return (
    <div className="landing min-h-screen">
      <header className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-6">
        <Link href="/" className="wordmark flex items-center gap-2 text-lg font-bold">
          <Mark />
          TaskFlow
        </Link>
        <Link href="/app" className="text-sm font-medium" style={{ color: 'var(--muted)' }}>
          Sign in
        </Link>
      </header>

      <main>
        <section className="mx-auto max-w-5xl px-6 pt-16 pb-14 sm:pt-24">
          <h1 className="max-w-3xl text-[44px] leading-[1.02] font-bold text-balance sm:text-7xl">
            Plan the work. Move it forward.
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed" style={{ color: 'var(--muted)' }}>
            TaskFlow keeps your projects, tasks and team in one place, with access that matches
            each person&rsquo;s role.
          </p>
          <div className="mt-9">
            <Link href="/app" className="btn">
              Get started
            </Link>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-6 pb-28">
          <HeroBoard />
        </section>

        <section className="mx-auto max-w-5xl px-6 pb-32">
          <div className="grid gap-10 md:grid-cols-[1fr_1.4fr] md:gap-20">
            <h2 className="text-3xl leading-tight font-bold sm:text-4xl">
              One workspace, three roles.
            </h2>
            <ul>
              {roles.map((r, i) => (
                <li
                  key={r.name}
                  className="grid gap-1 py-6 sm:grid-cols-[9rem_1fr] sm:gap-6"
                  style={{
                    borderTop: '1px solid var(--line)',
                    borderBottom: i === roles.length - 1 ? '1px solid var(--line)' : undefined,
                  }}
                >
                  <span className="font-semibold">{r.name}</span>
                  <span style={{ color: 'var(--muted)' }}>{r.body}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

      </main>

      <footer className="mx-auto w-full max-w-5xl px-6">
        <div
          className="flex h-20 items-center justify-between text-sm"
          style={{ color: 'var(--muted)', borderTop: '1px solid var(--line)' }}
        >
          <span>&copy; {new Date().getFullYear()} TaskFlow</span>
          <Link href="/app">Sign in</Link>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
