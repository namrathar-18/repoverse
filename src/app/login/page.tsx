import { Suspense } from "react";
import AuthForm from "@/components/AuthForm";
import { googleConfigured } from "@/lib/auth/google";
import { githubOauthConfigured } from "@/lib/auth/githubOauth";

export const metadata = { title: "Sign in · RepoVerse" };
export const dynamic = "force-dynamic";

export default function LoginPage() {
  return (
    <Suspense>
      <AuthForm
        mode="login"
        googleEnabled={googleConfigured()}
        githubEnabled={githubOauthConfigured()}
      />
    </Suspense>
  );
}
