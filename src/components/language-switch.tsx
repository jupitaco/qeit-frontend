"use client";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { Languages } from "lucide-react";
import { rememberLanguage } from "@/lib/language";

const NAMES = { en: "English", fr: "Français", pt: "Português" } as const;

/**
 * Changes the interface language now. The choice is a cookie, which the API also reads, so texts from the server
 * (library content, statements, messages) follow it; the account language still applies to emails and exports.
 */
export function LanguageSwitch({ tone = "light" }: { tone?: "light" | "dark"; signedIn?: boolean }) {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations("app");
  const change = (next: string) => {
    rememberLanguage(next);
    router.refresh();
    window.dispatchEvent(new Event("qeit:language-changed"));
  };
  return (
    <label className={`flex items-center gap-1.5 text-sm ${tone === "dark" ? "text-white/80" : "text-muted"}`}>
      <Languages size={16} aria-hidden />
      <span className="sr-only">{t("language")}</span>
      <select
        value={locale}
        onChange={(event) => change(event.target.value)}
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
