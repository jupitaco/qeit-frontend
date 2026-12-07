import type { ReactNode } from "react";
import { LanguageSwitch } from "./language-switch";
import { LOGO_SRC } from "@/lib/assets";

/** The frame around sign-in and invitation screens: QEIT branding on the left, the form on the right. */
export function AuthFrame({ title, intro, children }: { title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_520px]">
      <div className="hidden flex-col justify-between bg-iqas-navy p-10 text-white lg:flex">
        <img src={LOGO_SRC} alt="Project IQAS" className="h-12 w-auto self-start" />
        <div>
          <p className="font-display text-4xl font-semibold">QEIT</p>
          <p className="mt-2 max-w-md text-lg leading-7 text-white/75">Quality Evaluation and Improvement Tool</p>
          <p className="mt-1 text-xs font-medium uppercase tracking-[0.14em] text-iqas-amber">Instant and inclusive payment systems</p>
        </div>
        <p className="text-xs text-white/50">Apache 2.0 · Runs in your own environment</p>
      </div>
      <main id="main" className="flex flex-col justify-center px-6 py-10 sm:px-12">
        <div className="mb-8 flex items-center justify-between">
          <img src={LOGO_SRC} alt="Project IQAS" className="h-9 w-auto rounded bg-iqas-navy p-1 lg:hidden" />
          <span className="lg:hidden" />
          <LanguageSwitch />
        </div>
        <h1 className="text-2xl font-medium text-ink">{title}</h1>
        {intro && <p className="mt-1 text-base leading-6 text-muted">{intro}</p>}
        <div className="mt-6">{children}</div>
      </main>
    </div>
  );
}
