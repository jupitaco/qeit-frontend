import { Toaster } from "@/components/ui/sonner";
import { Providers } from "@/context/providers";
import { SessionProvider } from "@/lib/session";
import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import NextTopLoader from "nextjs-toploader";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "QEIT",
    template: "%s | QEIT",
  },
  description:
    "Quality Evaluation and Improvement Tool for instant payment systems",
  icons: { icon: "/images/favicon.png" },
  robots: { index: false, follow: false },
};

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const locale = await getLocale();
  const messages = await getMessages();
  const t = await getTranslations("app");
  return (
    <html lang={locale}>
      <body>
        <a href="#main" className="skip-link">
          {t("skip")}
        </a>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <Providers>
            {/* {children} */}
            <SessionProvider>{children}</SessionProvider>
          </Providers>
        </NextIntlClientProvider>
        <Toaster position="bottom-center" className="font-sans!" />
        <NextTopLoader showSpinner={false} />
      </body>
    </html>
  );
}
