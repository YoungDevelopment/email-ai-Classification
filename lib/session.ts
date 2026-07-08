import { cookies } from "next/headers"

import { DEFAULT_ROLE, isValidRole, userForRole, type Role } from "@/lib/users"

export const ROLE_COOKIE = "sms_role"

// Read the active dummy role from the cookie (App Router, async cookies()).
export async function getActiveRole(): Promise<Role> {
  const store = await cookies()
  const value = store.get(ROLE_COOKIE)?.value
  return isValidRole(value) ? value : DEFAULT_ROLE
}

export async function getActiveUser() {
  const role = await getActiveRole()
  return userForRole(role)
}
