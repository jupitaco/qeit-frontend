"use client";
import { LoginResponseType } from "@/types/auth";
import { partOfDay } from "@/utils/helpers";
import { useTranslations } from "next-intl";
import { createContext, FC, ReactNode, useContext } from "react";

// Define the type for context
type AuthContextType = {
  currentUser: LoginResponseType;
  greeting: string;
  can: (permission: string) => boolean;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: FC<{
  children: ReactNode;
  currentUser?: LoginResponseType;
}> = ({ currentUser, children }) => {
  const t = useTranslations("home");

  const greeting = t(`greeting.${partOfDay()}`, {
    name: String(
      currentUser?.user.name.split(/\s+/)[0] ?? currentUser?.user.name,
    ),
  });

  const value: AuthContextType = {
    greeting,
    currentUser: currentUser ?? ({} as LoginResponseType),
    can: (p) => Boolean(currentUser?.systemPermissions.includes(p)),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuthContext = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuthContext must be used within a AuthProvider");
  }
  return context;
};
