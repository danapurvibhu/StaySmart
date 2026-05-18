import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-background px-4">
      <SignIn appearance={{ elements: { cardBox: "shadow-none" } }} />
    </main>
  );
}
