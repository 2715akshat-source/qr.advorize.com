import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SignUp } from "@clerk/nextjs";
import { authEnabled } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Create an account",
  robots: { index: false, follow: false },
};

export default function SignUpPage() {
  if (!authEnabled) notFound();

  return (
    <section className="shell flex min-h-[80vh] items-center justify-center pt-36 pb-24">
      <SignUp />
    </section>
  );
}
