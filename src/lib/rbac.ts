import { UserRole } from "@prisma/client";

const permissions = {
  STUDENT: ["issue:create", "issue:read", "issue:vote", "issue:comment", "bus:read", "notification:read"],
  ADMIN: ["*"],
  DRIVER: ["bus:drive", "bus:location:write", "bus:read", "notification:read"]
} satisfies Record<UserRole, string[]>;

export function can(role: UserRole, permission: string) {
  return permissions[role].includes("*") || permissions[role].includes(permission);
}

export function routeForRole(role: UserRole) {
  switch (role) {
    case UserRole.ADMIN:
      return "/admin";
    case UserRole.DRIVER:
      return "/driver";
    default:
      return "/dashboard";
  }
}
