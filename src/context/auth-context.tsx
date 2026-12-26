"use client";
import { LoginResponseType } from "@/types/auth";
import { createContext, FC, ReactNode, useContext } from "react";

// Define the type for context
type AuthContextType = {
  currentUser: LoginResponseType;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: FC<{
  children: ReactNode;
  currentUser?: LoginResponseType;
}> = ({ currentUser, children }) => {
  const value: AuthContextType = {
    currentUser: currentUser ?? ({} as LoginResponseType),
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
