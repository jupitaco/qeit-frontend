"use client";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { call } from "./api";
import type { AssessmentRole, Me } from "./types";

type Session = {
  me: Me | null;
  loading: boolean;
  /** A system permission (IT administrator, library administrator, can lead). */
  can: (permission: string) => boolean;
  /** The caller's roles in any assessment. */
  hasRole: (...roles: AssessmentRole[]) => boolean;
  refresh: () => Promise<void>;
  signIn: (me: Me) => void;
};
const SessionContext = createContext<Session>({
  me: null,
  loading: true,
  can: () => false,
  hasRole: () => false,
  refresh: async () => {},
  signIn: () => {},
});

const PUBLIC = ["/sign-in", "/accept-invitation"];

export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ me: Me | null; loading: boolean }>({
    me: null,
    loading: true,
  });
  const router = useRouter();
  const pathname = usePathname();
  const refresh = useCallback(async () => {
    try {
      setState({ me: await call("me"), loading: false });
    } catch {
      setState({ me: null, loading: false });
    }
  }, []);
  useEffect(() => {
    void refresh();
    const ended = () => setState({ me: null, loading: false });
    window.addEventListener("qeit:signed-out", ended);
    return () => window.removeEventListener("qeit:signed-out", ended);
  }, [refresh]);
  useEffect(() => {
    if (
      !state.loading &&
      !state.me &&
      !PUBLIC.some((p) => pathname.startsWith(p))
    )
      router.replace(`/sign-in?next=${encodeURIComponent(pathname)}`);
  }, [state.loading, state.me, pathname, router]);
  const value: Session = {
    ...state,
    can: (p) => Boolean(state.me?.systemPermissions.includes(p)),
    hasRole: (...roles) =>
      Boolean(state.me?.memberships.some((m) => roles.includes(m.role))),
    refresh,
    signIn: (me) => setState({ me, loading: false }),
  };
  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export const useSession = () => useContext(SessionContext);
