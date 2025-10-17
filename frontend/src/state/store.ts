import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type {
  Line,
  Phase,
  PlannerSettings,
  PlannerStateSnapshot,
  ProspectItem,
  Scenario
} from "../types";
import seed from "./seed";
import { createId } from "../utils/id";

interface PlannerStore extends PlannerStateSnapshot {
  initialized: boolean;
  initialize: () => Promise<void>;
  upsertItem: (item: ProspectItem) => void;
  deleteItem: (id: string) => void;
  addScenario: (name: string, cloneFromId?: string | null) => void;
  updateScenario: (scenario: Partial<Scenario> & { id: string }) => void;
  setActiveScenario: (id: string) => void;
  updateSettings: (settings: Partial<PlannerSettings>) => void;
  moveItem: (itemId: string, vesselId: string, line: Line) => void;
  addPhaseToItem: (itemId: string, phase: Phase) => void;
  updatePhase: (itemId: string, phaseId: string, patch: Partial<Phase>) => void;
  removePhase: (itemId: string, phaseId: string) => void;
  toggleItemIncluded: (scenarioId: string, itemId: string, included: boolean) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

const STORAGE_KEY = "planner-state-v1";

const defaultSettings: PlannerSettings = {
  currency: "USD",
  defaultProbabilities: {
    Secured: 1,
    CommercialBase: 0.7,
    Alternative: 0.3
  },
  darkMode: true
};

const emptySnapshot: PlannerStateSnapshot = {
  vessels: [],
  items: [],
  scenarios: [],
  activeScenarioId: "",
  settings: defaultSettings
};

interface StoreWithHistory extends PlannerStore {
  historyPast: PlannerStateSnapshot[];
  historyFuture: PlannerStateSnapshot[];
  pushHistory: () => void;
}

export const usePlannerStore = create<StoreWithHistory>()(
  persist(
    (set, get) => ({
      ...emptySnapshot,
      initialized: false,
      canUndo: false,
      canRedo: false,
      historyPast: [],
      historyFuture: [],
      initialize: async () => {
        if (get().initialized && get().vessels.length) return;
        if (get().vessels.length) {
          set({ initialized: true });
          return;
        }
        try {
          const res = await fetch("/api/bootstrap");
          if (res.ok) {
            const snapshot = (await res.json()) as PlannerStateSnapshot;
            set({ ...snapshot, initialized: true });
            return;
          }
        } catch (err) {
          console.warn("Bootstrap fetch failed, using seed", err);
        }
        const snapshot = seed();
        set({ ...snapshot, initialized: true });
      },
      pushHistory: () => {
        const snapshot = getSnapshot(get());
        set((state) => {
          const past = [...state.historyPast, snapshot].slice(-25);
          return { historyPast: past, historyFuture: [], canUndo: past.length > 0, canRedo: false };
        });
      },
      upsertItem: (item) => {
        get().pushHistory();
        set((state) => {
          const idx = state.items.findIndex((i) => i.id === item.id);
          if (idx >= 0) {
            const next = [...state.items];
            next[idx] = item;
            return { items: next };
          }
          const nextScenario = state.scenarios.find((s) => s.id === state.activeScenarioId);
          if (nextScenario && !nextScenario.includedItemIds.includes(item.id)) {
            nextScenario.includedItemIds = [...nextScenario.includedItemIds, item.id];
          }
          return { items: [...state.items, item] };
        });
      },
      deleteItem: (id) => {
        get().pushHistory();
        set((state) => ({
          items: state.items.filter((item) => item.id !== id),
          scenarios: state.scenarios.map((scenario) => ({
            ...scenario,
            includedItemIds: scenario.includedItemIds.filter((itemId) => itemId !== id)
          }))
        }));
      },
      addScenario: (name, cloneFromId) => {
        get().pushHistory();
        set((state) => {
          const source =
            cloneFromId === null
              ? undefined
              : cloneFromId
                ? state.scenarios.find((s) => s.id === cloneFromId)
                : state.scenarios.find((s) => s.id === state.activeScenarioId);
          const scenario: Scenario = {
            id: createId(),
            name,
            createdAt: new Date().toISOString(),
            baseScenarioId: source?.id,
            includedItemIds: source ? [...source.includedItemIds] : []
          };
          return {
            scenarios: [...state.scenarios, scenario],
            activeScenarioId: scenario.id
          };
        });
      },
      updateScenario: (scenarioPatch) => {
        get().pushHistory();
        set((state) => ({
          scenarios: state.scenarios.map((scenario) =>
            scenario.id === scenarioPatch.id ? { ...scenario, ...scenarioPatch } : scenario
          )
        }));
      },
      setActiveScenario: (id) => set({ activeScenarioId: id }),
      updateSettings: (settings) => {
        get().pushHistory();
        set((state) => ({ settings: { ...state.settings, ...settings } }));
      },
      moveItem: (itemId, vesselId, line) => {
        get().pushHistory();
        set((state) => ({
          items: state.items.map((item) =>
            item.id === itemId
              ? { ...item, vesselId, line, probability: state.settings.defaultProbabilities[line] }
              : item
          )
        }));
      },
      addPhaseToItem: (itemId, phase) => {
        get().pushHistory();
        set((state) => ({
          items: state.items.map((item) =>
            item.id === itemId
              ? {
                  ...item,
                  phases: [...item.phases, phase].sort(
                    (a, b) => new Date(a.start).getTime() - new Date(b.start).getTime()
                  )
                }
              : item
          )
        }));
      },
      updatePhase: (itemId, phaseId, patch) => {
        get().pushHistory();
        set((state) => ({
          items: state.items.map((item) =>
            item.id === itemId
              ? {
                  ...item,
                  phases: item.phases
                    .map((phase) => (phase.id === phaseId ? { ...phase, ...patch } : phase))
                    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())
                }
              : item
          )
        }));
      },
      removePhase: (itemId, phaseId) => {
        get().pushHistory();
        set((state) => ({
          items: state.items.map((item) =>
            item.id === itemId
              ? { ...item, phases: item.phases.filter((phase) => phase.id !== phaseId) }
              : item
          )
        }));
      },
      toggleItemIncluded: (scenarioId, itemId, included) => {
        get().pushHistory();
        set((state) => ({
          scenarios: state.scenarios.map((scenario) => {
            if (scenario.id !== scenarioId) return scenario;
            const setIds = new Set(scenario.includedItemIds);
            if (included) {
              setIds.add(itemId);
            } else {
              setIds.delete(itemId);
            }
            return { ...scenario, includedItemIds: Array.from(setIds) };
          })
        }));
      },
      undo: () => {
        set((state) => {
          if (!state.historyPast.length) return state;
          const previous = state.historyPast[state.historyPast.length - 1];
          const future = [getSnapshot(state), ...state.historyFuture];
          return {
            ...previous,
            initialized: true,
            historyPast: state.historyPast.slice(0, -1),
            historyFuture: future,
            canUndo: state.historyPast.slice(0, -1).length > 0,
            canRedo: true
          };
        });
      },
      redo: () => {
        set((state) => {
          if (!state.historyFuture.length) return state;
          const next = state.historyFuture[0];
          const past = [...state.historyPast, getSnapshot(state)];
          return {
            ...next,
            initialized: true,
            historyPast: past,
            historyFuture: state.historyFuture.slice(1),
            canUndo: true,
            canRedo: state.historyFuture.slice(1).length > 0
          };
        });
      }
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage)
    }
  )
);

function getSnapshot(state: StoreWithHistory): PlannerStateSnapshot {
  return {
    vessels: structuredClone(state.vessels),
    items: structuredClone(state.items),
    scenarios: structuredClone(state.scenarios),
    activeScenarioId: state.activeScenarioId,
    settings: structuredClone(state.settings)
  };
}

export const regionColors: Record<string, string> = {
  Europe: "#2563eb",
  America: "#f97316",
  FarEast: "#059669",
  Mediterranean: "#7c3aed",
  Australia: "#facc15",
  MiddleEast: "#dc2626",
  Baltic: "#0ea5e9",
  Atlantic: "#9ca3af"
};

export const laneLabels: Record<Line, string> = {
  Secured: "Secured",
  CommercialBase: "Commercial Base",
  Alternative: "Alternatives"
};

export const laneBadge: Record<Line, string> = {
  Secured: "S",
  CommercialBase: "CB",
  Alternative: "ALT"
};
