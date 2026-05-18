import { ClerkProvider } from "@clerk/nextjs";
import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "CAMPUSFIX AI",
  description: "AI-powered smart campus management platform"
};

function AppProviders({ children }: { children: ReactNode }) {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const hasClerkKey =
    Boolean(publishableKey) &&
    publishableKey !== "pk_test_placeholder" &&
    (publishableKey?.startsWith("pk_test_") || publishableKey?.startsWith("pk_live_"));

  const themedApp = (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      {children}
      <Toaster richColors position="top-right" />
    </ThemeProvider>
  );

  return hasClerkKey ? <ClerkProvider>{themedApp}</ClerkProvider> : themedApp;
}

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
