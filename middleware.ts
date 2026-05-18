import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

function hasClerkConfig() {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const secretKey = process.env.CLERK_SECRET_KEY;
  return (
    publishableKey !== "pk_test_placeholder" &&
    secretKey !== "sk_test_placeholder" &&
    (publishableKey?.startsWith("pk_test_") || publishableKey?.startsWith("pk_live_")) &&
    (secretKey?.startsWith("sk_test_") || secretKey?.startsWith("sk_live_"))
  );
}

const isProtectedRoute = createRouteMatcher([
  "/dashboard(.*)",
  "/admin(.*)",
  "/driver(.*)",
  "/buses(.*)",
  "/issues(.*)",
  "/report(.*)"
]);

export default clerkMiddleware(async (auth, req) => {
  if (!hasClerkConfig()) return;

  if (isProtectedRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: ["/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)", "/(api|trpc)(.*)"]
};
