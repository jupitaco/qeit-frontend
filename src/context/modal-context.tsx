"use client";
import { useModal } from "@/hooks/use-modal";
import { createContext, ReactNode, useContext } from "react";

type othersdata = {};

// Define the type for the context
type ModalContextType = ReturnType<typeof useModal>;

// Create the context
const ModalContext = createContext<ModalContextType | undefined>(undefined);

// Define the provider component
export const ModalProvider = ({ children }: { children: ReactNode }) => {
  const modals = useModal();

  const val = { ...modals };

  return <ModalContext.Provider value={val}>{children}</ModalContext.Provider>;
};

// Custom hook to consume the context
export const useModalContext = (): ModalContextType => {
  const context = useContext(ModalContext);
  if (!context) {
    throw new Error("useModalContext must be used within a ModalProvider");
  }
  return context;
};
