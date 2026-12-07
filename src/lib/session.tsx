"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import { api, type User } from "./api";

type Session = { user: User | null; permissions: string[]; loading: boolean; can: (permission: string) => boolean; refresh: () => Promise<void>; signIn: (user: User, permissions: string[]) => void };
const SessionContext = createContext<Session>({ user: null, permissions: [], loading: true, can: () => false, refresh: async () => {}, signIn: () => {} });

const PUBLIC = ["/sign-in", "/invite"];

export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ user: User | null; permissions: string[]; loading: boolean }>({ user: null, permissions: [], loading: true });
  const router = useRouter();
  const pathname = usePathname();
  const refresh = async () => {
    try {
      const me = await api<{ user: User; permissions: string[] }>("/auth/me");
      setState({ user: me.user, permissions: me.permissions, loading: false });
    } catch {
      setState({ user: null, permissions: [], loading: false });
    }
  };
  useEffect(() => {
    void refresh();
    const ended = () => setState({ user: null, permissions: [], loading: false });
    window.addEventListener("qeit:signed-out", ended);
    return () => window.removeEventListener("qeit:signed-out", ended);
  }, []);
  useEffect(() => {
    if (!state.loading && !state.user && !PUBLIC.some((p) => pathname.startsWith(p))) router.replace(`/sign-in?next=${encodeURIComponent(pathname)}`);
  }, [state.loading, state.user, pathname, router]);
  return <SessionContext.Provider value={{ ...state, can: (p) => state.permissions.includes(p), refresh, signIn: (user, permissions) => setState({ user, permissions, loading: false }) }}>{children}</SessionContext.Provider>;
}

export const useSession = () => useContext(SessionContext);
