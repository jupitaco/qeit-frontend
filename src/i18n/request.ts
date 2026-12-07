import { getRequestConfig } from "next-intl/server";
import { cookies, headers } from "next/headers";

export const LOCALES = ["en", "fr", "pt"] as const;
export type Locale = (typeof LOCALES)[number];
export const LANGUAGE_COOKIE = "qeit_lang";

/** The language comes from the person's choice (a cookie), else the browser, else English. */
export default getRequestConfig(async () => {
  const chosen = (await cookies()).get(LANGUAGE_COOKIE)?.value;
  const browser = ((await headers()).get("accept-language") ?? "").slice(0, 2);
  const locale = (LOCALES as readonly string[]).includes(chosen ?? "") ? chosen! : (LOCALES as readonly string[]).includes(browser) ? browser : "en";
  return { locale, messages: (await import(`../../messages/${locale}.json`)).default };
});
