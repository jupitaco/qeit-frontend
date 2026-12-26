import { useModalContext } from "@/context/modal-context";
import logo from "@/public/images/iqas-logo.png";
import { cn } from "cn";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import Link from "next/link";
import { MOBILE_SIDEBAR_ID } from "../sidebar/sidebar-wrapper";

function BrandLogo({
  isSidebar,
  className,
}: {
  isSidebar?: boolean;
  className?: string;
}) {
  const tApp = useTranslations("app");
  const t = useTranslations("shell");
  const { closeModal } = useModalContext();

  return (
    <div className="flex items-center gap-2.5">
      <Link
        href="/"
        className={cn(
          "flex min-w-0 flex-1 items-center gap-2.5 rounded-lg",
          className,
        )}
      >
        <Image src={logo} className="h-12 w-auto" alt="IQAS Logo" />
        {isSidebar && (
          <>
            <span aria-hidden className="h-7 w-px shrink-0 bg-white/15" />
            <span className="flex min-w-0 flex-1 flex-col whitespace-nowrap">
              <span className="font-display text-[22px] font-semibold leading-5.5 text-white">
                QEIT
              </span>
              <span className="truncate text-[11px] leading-4 text-white/65">
                {tApp("tagline")}
              </span>
            </span>
          </>
        )}
      </Link>

      {isSidebar && (
        <button
          type="button"
          onClick={() => closeModal(MOBILE_SIDEBAR_ID)}
          aria-label={t("closeMenu")}
          className="grid lg:hidden h-7 w-7 shrink-0 place-items-center rounded-full text-white/65 hover:bg-white/10 hover:text-white"
        >
          <X size={16} aria-hidden />
        </button>
      )}
    </div>
  );
}

export default BrandLogo;
