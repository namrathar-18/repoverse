import { Suspense } from "react";
import AuthForm from "@/components/AuthForm";
import { googleConfigured } from "@/lib/auth/google";
import { githubOauthConfigured } from "@/lib/auth/githubOauth";

export const metadata = { title: "Sign up · RepoVerse" };
export const dynamic = "force-dynamic";

export default function SignupPage() {
  return (
    <Suspense>
      <AuthForm
        mode="signup"
        googleEnabled={googleConfigured()}
        githubEnabled={githubOauthConfigured()}
      />
    </Suspense>
  );
}
