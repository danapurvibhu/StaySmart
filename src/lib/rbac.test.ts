import { describe, expect, it } from "vitest";
import { UserRole } from "@prisma/client";
import { can, routeForRole } from "./rbac";

describe("rbac", () => {
  it("gives admins full access", () => {
    expect(can(UserRole.ADMIN, "issue:update")).toBe(true);
    expect(can(UserRole.ADMIN, "anything")).toBe(true);
  });

  it("scopes driver permissions", () => {
    expect(can(UserRole.DRIVER, "bus:location:write")).toBe(true);
    expect(can(UserRole.DRIVER, "issue:create")).toBe(false);
  });

  it("routes users to the correct dashboards", () => {
    expect(routeForRole(UserRole.ADMIN)).toBe("/admin");
    expect(routeForRole(UserRole.DRIVER)).toBe("/driver");
    expect(routeForRole(UserRole.STUDENT)).toBe("/dashboard");
  });
});
