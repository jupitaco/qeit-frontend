"use client";
import type { ReactNode } from "react";
import { LanguageMenu } from "../language-switch";
import BrandLogo from "../ui/brand-logo";

/**
 * The Access screens from the Figma design: the isolated IQAS logo over a 440px white card on iqas-deep.
 * Signed out there is no navigation, only a way back in. The language switch stays, top right.
 */
export function AuthFrame({
  title,
  intro,
  children,
}: {
  title?: ReactNode;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-iqas-deep px-4 py-8 sm:py-12">
      <div className="absolute right-4 top-4">
        <LanguageMenu />
      </div>
      <main
        id="main"
        tabIndex={-1}
        className="flex w-full max-w-110 flex-col items-center gap-6"
      >
        <BrandLogo />
        <section className="animate-in w-full rounded-(--radius-control) bg-white p-5 shadow-[0_24px_60px_rgba(4,10,24,0.45)] sm:p-7">
          {title && (
            <h1 className="text-[22px] font-medium leading-7 text-ink">
              {title}
            </h1>
          )}
          {intro && <div className="text-sm leading-5 text-muted">{intro}</div>}
          <div className={title ? "pt-6" : undefined}>{children}</div>
        </section>
      </main>
    </div>
  );
}
