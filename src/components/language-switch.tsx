"use client";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { Languages } from "lucide-react";
import { api } from "@/lib/api";

const NAMES = { en: "English", fr: "Français", pt: "Português" } as const;

/** Changes the interface language now and, when signed in, remembers it for emails and reports. */
export function LanguageSwitch({ tone = "light", signedIn = false }: { tone?: "light" | "dark"; signedIn?: boolean }) {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations("app");
  const change = async (next: string) => {
    document.cookie = `qeit_lang=${next}; path=/; max-age=31536000; samesite=lax`;
    if (signedIn) await api("/auth/me", { method: "PATCH", body: { language: next } }).catch(() => undefined);
    router.refresh();
  };
  return (
    <label className={`flex items-center gap-1.5 text-sm ${tone === "dark" ? "text-white/80" : "text-muted"}`}>
      <Languages size={16} aria-hidden />
      <span className="sr-only">{t("language")}</span>
      <select
        value={locale}
        onChange={(event) => void change(event.target.value)}
        className={`rounded-md bg-transparent py-1 pr-1 outline-none ${tone === "dark" ? "text-white [&_option]:text-ink" : "text-ink"}`}
      >
        {Object.entries(NAMES).map(([code, name]) => (
          <option key={code} value={code}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
