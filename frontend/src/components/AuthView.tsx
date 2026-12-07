'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../../backend/types';

function Mark() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden>
      <rect x="2" y="3" width="10" height="4" rx="2" fill="var(--accent)" />
      <rect x="6" y="9" width="14" height="4" rx="2" fill="var(--accent)" opacity="0.65" />
      <rect x="3" y="15" width="8" height="4" rx="2" fill="var(--accent)" opacity="0.35" />
    </svg>
  );
}

function Field({
  label,
  id,
  children,
}: {
  label: string;
  id: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      {children}
    </div>
  );
}

export const AuthView: React.FC = () => {
  const { login, register, switchDemoUser } = useAuth();
  const [isRegister, setIsRegister] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole>('DEVELOPER');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email.trim(), password);
    } catch (err: any) {
      setError(err.message || 'Could not sign in. Check your email and password.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await register({
        email: registerEmail.trim(),
        password: registerPassword,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        role: selectedRole,
      });
    } catch (err: any) {
      setError(err.message || 'Could not create the account. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (register: boolean) => {
    setError(null);
    setIsRegister(register);
  };

  return (
    <div className="landing min-h-screen">
      <header className="mx-auto flex h-16 w-full max-w-5xl items-center px-6">
        <Link href="/" className="wordmark flex items-center gap-2 text-lg font-bold">
          <Mark />
          TaskFlow
        </Link>
      </header>

      <main className="mx-auto w-full max-w-[400px] px-6 pt-12 pb-24 sm:pt-20">
        <h1 className="text-4xl leading-tight font-bold">
          {isRegister ? 'Create your account' : 'Sign in'}
        </h1>
        <p className="mt-3" style={{ color: 'var(--muted)' }}>
          {isRegister
            ? 'Pick the role that fits how you will use TaskFlow.'
            : 'Welcome back. Enter your details to continue.'}
        </p>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-lg border px-3.5 py-3 text-sm"
            style={{ background: '#fdeeee', borderColor: '#f3c4c6', color: '#a3161b' }}
          >
            {error}
          </div>
        )}

        {!isRegister ? (
          <form onSubmit={handleLoginSubmit} className="mt-8 space-y-5">
            <Field label="Email" id="email">
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="field"
                placeholder="you@company.com"
              />
            </Field>
            <Field label="Password" id="password">
              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="field"
              />
            </Field>
            <button type="submit" disabled={loading} className="btn w-full justify-center">
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="mt-8 space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <Field label="First name" id="firstName">
                <input
                  id="firstName"
                  type="text"
                  required
                  autoComplete="given-name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="field"
                />
              </Field>
              <Field label="Last name" id="lastName">
                <input
                  id="lastName"
                  type="text"
                  required
                  autoComplete="family-name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="field"
                />
              </Field>
            </div>
            <Field label="Email" id="registerEmail">
              <input
                id="registerEmail"
                type="email"
                required
                autoComplete="email"
                value={registerEmail}
                onChange={(e) => setRegisterEmail(e.target.value)}
                className="field"
                placeholder="you@company.com"
              />
            </Field>
            <Field label="Password" id="registerPassword">
              <input
                id="registerPassword"
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={registerPassword}
                onChange={(e) => setRegisterPassword(e.target.value)}
                className="field"
                placeholder="At least 6 characters"
              />
            </Field>
            <Field label="Role" id="role">
              <select
                id="role"
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value as UserRole)}
                className="field"
              >
                <option value="DEVELOPER">Developer: works on assigned tasks</option>
                <option value="MANAGER">Manager: plans projects and assigns tasks</option>
                <option value="ADMIN">Admin: full control of the workspace</option>
              </select>
            </Field>
            <button type="submit" disabled={loading} className="btn w-full justify-center">
              {loading ? 'Creating account…' : 'Create account'}
            </button>
          </form>
        )}

        <p className="mt-6 text-sm" style={{ color: 'var(--muted)' }}>
          {isRegister ? 'Already have an account? ' : 'No account yet? '}
          <button
            type="button"
            onClick={() => switchMode(!isRegister)}
            className="font-semibold underline underline-offset-4"
            style={{ color: 'var(--ink)' }}
          >
            {isRegister ? 'Sign in' : 'Create one'}
          </button>
        </p>

        <div className="mt-10 border-t pt-8" style={{ borderColor: 'var(--line)' }}>
          <p className="text-sm font-medium">Try a demo account</p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {(['ADMIN', 'MANAGER', 'DEVELOPER'] as UserRole[]).map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => switchDemoUser(role)}
                className="btn-quiet"
              >
                {role.charAt(0) + role.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};
