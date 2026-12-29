"use client";
import Button from "@/components/ui/button";
import { showErrorToast, showSuccessToast } from "@/lib/toast";
import { SignInInput, signinSchema } from "@/schemas/auth.schema";
import { signinAction } from "@/services/actions/auth.action";
import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound, LogIn, Mail } from "lucide-react";
import { useTranslations } from "next-intl";
import { useAction } from "next-safe-action/hooks";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { ErrorBox } from "../ui/empty-uis";
import FormInput from "../ui/form/form-input";

export function SignInForm() {
  const t = useTranslations("auth");
  const { push } = useRouter();
  const [error, setError] = useState<string>("");

  const { isPending, execute, hasErrored } = useAction(signinAction, {
    onSuccess: (res) => {
      showSuccessToast(res?.data?.message);
    },
    onError: (error) => {
      const validMsg = error?.error?.validationErrors?._errors
        ?.map((e: string) => e)
        .join(", ");
      const errorMsg = error?.error?.serverError?.message;
      const message = errorMsg ?? validMsg;
      setError(message!);
      showErrorToast(message!);
    },
    onSettled: () => {
      setError("");
      push("/");
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignInInput>({
    resolver: zodResolver(signinSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data: SignInInput) => {
    execute(data);
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-4"
      noValidate
    >
      {error && <ErrorBox message={error} />}

      <FormInput
        label={t("email")}
        id="email"
        icon={Mail}
        type="email"
        autoComplete="username"
        required
        placeholder={t("emailPlaceholder")}
        {...register("email")}
        error={errors.email?.message}
      />
      <FormInput
        label={t("password")}
        id="password"
        icon={KeyRound}
        type="password"
        autoComplete="current-password"
        required
        placeholder={t("passwordPlaceholder")}
        {...register("password")}
        error={errors.password?.message}
      />

      <Button type="submit" iconRight={LogIn} isLoading={isPending} size="lg">
        {t("signIn")}
      </Button>
      <p className="pt-1 text-center text-sm leading-5 text-primary">
        {t("lockedHelp")}
      </p>
    </form>
  );
}
