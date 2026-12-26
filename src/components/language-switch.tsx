"use client";
import { rememberLanguage } from "@/lib/language";
import { cn } from "cn";
import { ChevronDown } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

const LANGUAGES = ["en", "fr", "pt"] as const;

/** The language switch in the TopBar: the interface and the server's texts change now (a cookie the API reads too). */
export function LanguageMenu({ align = "end" }: { align?: "start" | "end" }) {
  const t = useTranslations("shell");
  const locale = useLocale();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const id = useId();
  useDismiss(open, wrap, () => setOpen(false));
  const change = (next: string) => {
    rememberLanguage(next);
    setOpen(false);
    router.refresh();
    window.dispatchEvent(new Event("qeit:language-changed"));
  };
  return (
    <div ref={wrap} className="relative shrink-0">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={t("languageButton", {
          language: t(`languages.${locale}.name`),
        })}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex h-9.5 items-center gap-1.5 rounded-lg border bg-white py-2 pl-3 pr-2.5 text-sm font-medium text-ink transition hover:bg-subtle",
          open ? "border-primary" : "border-line-strong",
        )}
      >
        <span className="hidden sm:inline">
          {t(`languages.${locale}.name`)}
        </span>
        <span className="uppercase sm:hidden">{locale}</span>
        <ChevronDown
          size={16}
          strokeWidth={1.4}
          className={cn("text-muted transition", open && "rotate-180")}
          aria-hidden
        />
      </button>
      {open && (
        <div
          id={id}
          className={cn(
            "animate-in absolute top-full z-40 mt-2 w-70 max-w-[calc(100vw-2rem)] rounded-xl border border-line bg-white p-4 shadow-[0_1px_2px_rgba(20,28,56,0.08),var(--shadow-float)]",
            align === "end" ? "right-0" : "left-0",
          )}
        >
          <fieldset className="flex flex-col gap-1.5 p-3">
            <legend className="mb-1.5 text-xs leading-4 text-muted">
              {t("language")}
            </legend>
            {LANGUAGES.map((code) => {
              const selected = code === locale;
              return (
                <label
                  key={code}
                  className={cn(
                    "flex cursor-pointer items-start gap-2 rounded-xl border px-2.5 py-2",
                    selected
                      ? "border-primary bg-[#f3f5fb]"
                      : "border-line bg-white hover:bg-subtle",
                  )}
                >
                  <input
                    type="radio"
                    name={`${id}-language`}
                    value={code}
                    checked={selected}
                    onChange={() => change(code)}
                    className="mt-0.75 h-4 w-4 shrink-0 accent-primary"
                  />
                  <span className="flex min-w-0 flex-col" lang={code}>
                    <span className="text-sm leading-5 text-ink">
                      {t(`languages.${code}.name`)}
                    </span>
                    <span className="text-xs leading-4 text-muted">
                      {t(`languages.${code}.texts`)}
                    </span>
                  </span>
                </label>
              );
            })}
            <p className="mt-1 text-xs leading-4 text-muted">
              {t("languageNote")}
            </p>
          </fieldset>
        </div>
      )}
    </div>
  );
}

/** Close a popover on Escape or a click outside it. */
export function useDismiss(
  open: boolean,
  wrap: React.RefObject<HTMLElement | null>,
  close: () => void,
) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    const onDown = (event: PointerEvent) => {
      if (!wrap.current?.contains(event.target as Node)) close();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open, wrap, close]);
}
