"use client";

import {
  createContext,
  useContext,
  type ReactNode,
} from "react";
import { useSearchParams } from "next/navigation";

type Mode = "default" | "manage";

const ManagementContext = createContext<Mode>("default");

export function ManagementProvider({ children }: { children: ReactNode }) {
  const searchParams = useSearchParams();
  const mode: Mode = searchParams.get("manage") === "true" ? "manage" : "default";

  return (
    <ManagementContext.Provider value={mode}>
      {children}
    </ManagementContext.Provider>
  );
}

export function useManagementMode() {
  return useContext(ManagementContext);
}
