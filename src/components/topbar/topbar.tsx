"use client";
import { useAuthContext } from "@/context/auth-context";
import { useModalContext } from "@/context/modal-context";
import { Menu } from "lucide-react";
import { useTranslations } from "next-intl";
import { LanguageMenu } from "../language-switch";
import { MOBILE_SIDEBAR_ID } from "../sidebar/sidebar-wrapper";
import PopoverWrapper from "../ui/popover/popover-wrapper";
import { UserInitialsAvatar } from "../ui/screens-uis";
import Hambugger from "./hambugger";
import UserCard from "./userCard";

export function TopBar() {
  const t = useTranslations("shell");
  const { openModal } = useModalContext();

  //  const { assessment, sample } = useShell();
  // const { pathId } = useNav();
  // const showSample = pathId
  //   ? Boolean(assessment?.id === pathId && assessment.sample)
  //   : sample;
  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-line bg-white px-4 md:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={() => openModal(MOBILE_SIDEBAR_ID)}
          aria-label={t("openMenu")}
          className="-ml-1 grid h-10 w-10 shrink-0 place-items-center rounded-xl text-ink hover:bg-subtle lg:hidden"
        >
          <Menu size={24} strokeWidth={1.7} aria-hidden />
        </button>
        {/* <nav aria-label={t("breadcrumb")} className="min-w-0">
          <ol className="flex min-w-0 items-center gap-1">
            {crumbs.map((crumb, index) => {
              const last = index === crumbs.length - 1;
              return (
                <li
                  key={`${crumb.label}-${index}`}
                  className={cx(
                    "min-w-0 items-center gap-1",
                    last ? "flex" : "hidden sm:flex",
                  )}
                >
                  {last ? (
                    <span
                      aria-current="page"
                      className="truncate text-base font-medium leading-7 tracking-[-0.01em] text-ink md:text-lg"
                    >
                      {crumb.label}
                    </span>
                  ) : crumb.href ? (
                    <Link
                      href={crumb.href}
                      className="truncate whitespace-nowrap text-base leading-7 tracking-[-0.01em] text-muted hover:text-ink md:text-lg"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="truncate whitespace-nowrap text-base leading-7 tracking-[-0.01em] text-muted md:text-lg">
                      {crumb.label}
                    </span>
                  )}
                  {!last && (
                    <ChevronRight
                      size={20}
                      strokeWidth={1.7}
                      className="shrink-0 text-muted"
                      aria-hidden
                    />
                  )}
                </li>
              );
            })}
          </ol>
        </nav> */}
        {/* {showSample && (
          <span className="hidden h-6 shrink-0 items-center gap-1.5 rounded-md border border-line bg-white px-2 text-xs leading-4 text-[#5a3f8c] md:inline-flex">
            <FlaskConical size={12} aria-hidden /> {t("sample")}
          </span>
        )} */}
      </div>
      <LanguageMenu />
    </header>
  );
}
