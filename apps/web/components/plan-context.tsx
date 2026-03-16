"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useSessionStorage, useDebouncedWrite } from "@/hooks/use-storage";

interface AddonSelection {
  addon_id: number;
  quantity: number;
}

interface PlanState {
  customerName: string;
  selectedPlanId: string;
  startDate: string;
  contractLength: string;
  addonSelections: AddonSelection[];
}

interface PlanContextValue extends PlanState {
  setCustomerName: (value: string) => void;
  setSelectedPlanId: (value: string) => void;
  setStartDate: (value: string) => void;
  setContractLength: (value: string) => void;
  setAddonSelections: React.Dispatch<React.SetStateAction<AddonSelection[]>>;
  resetSession: () => void;
}

const defaultState: PlanState = {
  customerName: "",
  selectedPlanId: "",
  startDate: "",
  contractLength: "12",
  addonSelections: [],
};

const SESSION_KEY = "order-builder:session";

function planKey(uuid: string) {
  return `order-builder:${uuid}`;
}

const PlanContext = createContext<PlanContextValue | null>(null);

export function PlanProvider({ children }: { children: ReactNode }) {
  const [initialized, setInitialized] = useState(false);
  const uuidRef = useRef("");
  const [state, setState] = useState<PlanState>(defaultState);

  const storage = useSessionStorage();
  const { debouncedSetItem } = useDebouncedWrite();

  // Load session on mount
  useEffect(() => {
    let uuid = storage.getString(SESSION_KEY);
    if (uuid) {
      const loaded = storage.getItem<PlanState>(planKey(uuid));
      if (loaded) {
        uuidRef.current = uuid;
        setState(loaded);
        setInitialized(true);
        return;
      }
    }
    uuid = uuid ?? crypto.randomUUID();
    uuidRef.current = uuid;
    storage.setString(SESSION_KEY, uuid);
    setInitialized(true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Debounced persist on state change
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    if (!initialized) return;
    debouncedSetItem(planKey(uuidRef.current), stateRef.current);
  }, [initialized, state, debouncedSetItem]);

  const setCustomerName = useCallback(
    (value: string) => setState((prev) => ({ ...prev, customerName: value })),
    []
  );
  const setSelectedPlanId = useCallback(
    (value: string) => setState((prev) => ({ ...prev, selectedPlanId: value })),
    []
  );
  const setStartDate = useCallback(
    (value: string) => setState((prev) => ({ ...prev, startDate: value })),
    []
  );
  const setContractLength = useCallback(
    (value: string) => setState((prev) => ({ ...prev, contractLength: value })),
    []
  );
  const setAddonSelections = useCallback(
    (value: React.SetStateAction<AddonSelection[]>) =>
      setState((prev) => ({
        ...prev,
        addonSelections:
          typeof value === "function" ? value(prev.addonSelections) : value,
      })),
    []
  );

  const resetSession = useCallback(() => {
    storage.removeItem(planKey(uuidRef.current));
    const newUuid = crypto.randomUUID();
    uuidRef.current = newUuid;
    storage.setString(SESSION_KEY, newUuid);
    setState({ ...defaultState });
  }, [storage]);

  if (!initialized) return null;

  return (
    <PlanContext.Provider
      value={{
        ...state,
        setCustomerName,
        setSelectedPlanId,
        setStartDate,
        setContractLength,
        setAddonSelections,
        resetSession,
      }}
    >
      {children}
    </PlanContext.Provider>
  );
}

export function usePlanContext() {
  const ctx = useContext(PlanContext);
  if (!ctx) throw new Error("usePlanContext must be used within PlanProvider");
  return ctx;
}
