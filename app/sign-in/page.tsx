import { SignInForm } from "@/app/components/sign-in-form";

export default function SignInPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-12">
      <h1 className="text-3xl font-semibold">Sign in</h1>
      <p className="text-zinc-700">
        Use a seeded account. Seller A: seller-a@tradefair.local. Seller B:
        seller-b@tradefair.local. Admin: admin@tradefair.local.
      </p>
      <SignInForm />
    </main>
  );
}
