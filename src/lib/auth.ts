import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { prisma } from "./prisma";
import type { SessionUser } from "./types";

const demoUser: SessionUser = {
  id: "demo-user",
  clerkId: "demo-user",
  email: "demo@campusfix.ai",
  fullName: "Demo User",
  role: UserRole.ADMIN,
  departmentId: null
};

function hasClerkConfig() {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const secretKey = process.env.CLERK_SECRET_KEY;
  return (
    Boolean(process.env.DATABASE_URL) &&
    publishableKey !== "pk_test_placeholder" &&
    secretKey !== "sk_test_placeholder" &&
    (publishableKey?.startsWith("pk_test_") || publishableKey?.startsWith("pk_live_")) &&
    (secretKey?.startsWith("sk_test_") || secretKey?.startsWith("sk_live_"))
  );
}

function normalizeRole(role: unknown): UserRole {
  const value = String(role ?? "STUDENT").toUpperCase();
  if (value === "ADMIN") return UserRole.ADMIN;
  if (value === "DRIVER") return UserRole.DRIVER;
  return UserRole.STUDENT;
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  if (!hasClerkConfig()) {
    return demoUser;
  }

  const { auth, currentUser } = await import("@clerk/nextjs/server");
  const { userId } = await auth().catch(() => ({ userId: null }));
  if (!userId) return demoUser;

  const clerkUser = await currentUser().catch(() => null);
  const email = clerkUser?.emailAddresses[0]?.emailAddress;
  if (!email) return null;

  const role = normalizeRole(clerkUser?.publicMetadata.role);
  const profile = await prisma.user.upsert({
    where: { clerkId: userId },
    update: {
      email,
      name: clerkUser?.fullName ?? email.split("@")[0],
      googleAvatarUrl: clerkUser?.imageUrl,
      role
    },
    create: {
      clerkId: userId,
      email,
      name: clerkUser?.fullName ?? email.split("@")[0],
      googleAvatarUrl: clerkUser?.imageUrl,
      role
    }
  });

  return {
    id: profile.id,
    clerkId: profile.clerkId,
    email: profile.email,
    fullName: profile.name,
    role: profile.role,
    departmentId: profile.departmentId
  };
}

export async function requireUser(roles?: UserRole[]) {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (roles && !roles.includes(user.role)) redirect("/dashboard");
  return user;
}
