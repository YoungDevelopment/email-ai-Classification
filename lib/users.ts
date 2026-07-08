export type Role = "Admin" | "Agent" | "Compliance" | "Operations"

export type DummyUser = {
  id: string
  name: string
  role: Role
  initials: string
}

// Hardcoded dummy users (no real auth). The role switcher picks one of these.
export const USERS: DummyUser[] = [
  { id: "u_admin", name: "Avery Admin", role: "Admin", initials: "AA" },
  { id: "u_agent", name: "Sam Agent", role: "Agent", initials: "SA" },
  { id: "u_compliance", name: "Cora Compliance", role: "Compliance", initials: "CC" },
  { id: "u_operations", name: "Otto Operations", role: "Operations", initials: "OO" },
]

export const ROLES: Role[] = ["Admin", "Agent", "Compliance", "Operations"]

export const DEFAULT_ROLE: Role = "Admin"

export function userForRole(role: Role): DummyUser {
  return USERS.find((u) => u.role === role) ?? USERS[0]
}

export type NavKey =
  | "dashboard"
  | "tickets"
  | "files"
  | "compliance"
  | "operations"
  | "config"

// Which nav items each role can see.
const ROLE_NAV: Record<Role, NavKey[]> = {
  Admin: ["dashboard", "tickets", "files", "compliance", "operations", "config"],
  Agent: ["dashboard", "tickets", "files"],
  Compliance: ["dashboard", "compliance", "tickets"],
  Operations: ["dashboard", "operations", "tickets"],
}

export function canSee(role: Role, nav: NavKey): boolean {
  return ROLE_NAV[role].includes(nav)
}

// Compliance/Operations work their scoped queues but treat the general
// tickets list as read-only-ish. Admin/Agent can mutate tickets freely.
export function canEditTickets(role: Role): boolean {
  return role === "Admin" || role === "Agent"
}

export function isValidRole(value: string | undefined | null): value is Role {
  return value === "Admin" || value === "Agent" || value === "Compliance" || value === "Operations"
}
