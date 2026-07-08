"use client";

import * as React from "react";
import { USERS } from "@/lib/shared";
import type { Role, User } from "@/lib/types";

interface RoleContextValue {
  role: Role;
  user: User;
  setRole: (role: Role) => void;
}

const RoleContext = React.createContext<RoleContextValue | null>(null);

const STORAGE_KEY = "email-console-role";

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [role, setRoleState] = React.useState<Role>("Admin");

  React.useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY) as Role | null;
    if (stored && USERS.some((u) => u.role === stored)) {
      setRoleState(stored);
    }
  }, []);

  const setRole = React.useCallback((next: Role) => {
    setRoleState(next);
    window.localStorage.setItem(STORAGE_KEY, next);
  }, []);

  const user = USERS.find((u) => u.role === role) ?? USERS[0];

  return (
    <RoleContext.Provider value={{ role, user, setRole }}>
      {children}
    </RoleContext.Provider>
  );
}

export function useRole() {
  const ctx = React.useContext(RoleContext);
  if (!ctx) throw new Error("useRole must be used within RoleProvider");
  return ctx;
}
