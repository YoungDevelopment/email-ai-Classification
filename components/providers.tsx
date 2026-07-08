"use client";

import * as React from "react";
import { ThemeProvider } from "@/components/theme-provider";
import { RoleProvider } from "@/components/role-context";
import { ToastProvider } from "@/components/toast";
import { AppShell } from "@/components/app-shell";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <RoleProvider>
        <ToastProvider>
          <AppShell>{children}</AppShell>
        </ToastProvider>
      </RoleProvider>
    </ThemeProvider>
  );
}
