import { AuthFrame } from "@/components/auth/auth-frame";
import { SignInForm } from "@/components/auth/signin-form";
import { Metadata } from "next";
import { useTranslations } from "next-intl";

export const metadata: Metadata = {
  title: "Sign In",
};

export default function SignInPage() {
  return (
    <AuthFrame
      title={useTranslations("auth")("signInTitle")}
      intro={useTranslations("auth")("signInIntro")}
    >
      <SignInForm />
    </AuthFrame>
  );
}
