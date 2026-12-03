"use client";

import { AuthProvider } from "@/context/AuthContext";
import { AppShell } from "@/components/AppShell";

export default function ProductApp() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
