import { useMemo, useSyncExternalStore } from "react";
import { getLocation, goBack, navigate, subscribe } from "./router-store";

export function usePathname() {
  return useSyncExternalStore(subscribe, () => getLocation().pathname);
}
export function useSearchParams() {
  const search = useSyncExternalStore(subscribe, () => getLocation().search);
  return useMemo(() => new URLSearchParams(search), [search]);
}
export function useRouter() {
  return useMemo(
    () => ({
      push: (href: string) => navigate(href),
      replace: (href: string) => navigate(href, true),
      back: () => goBack(),
      forward: () => {},
      refresh: () => {},
      prefetch: () => {},
    }),
    [],
  );
}
export function notFound(): never {
  throw new Error("Not found");
}
export function redirect(href: string): never {
  navigate(href, true);
  throw new Error("Redirected");
}
