export type UUID = string;

export type Region =
  | "Europe"
  | "America"
  | "FarEast"
  | "Mediterranean"
  | "Australia"
  | "MiddleEast"
  | "Baltic"
  | "Atlantic";

export type Line = "Secured" | "CommercialBase" | "Alternative";

export type PhaseType = "Work" | "Mobilization";

export interface Vessel {
  id: UUID;
  name: string;
}

export interface Phase {
  id: UUID;
  type: PhaseType;
  label?: string;
  start: string;
  end: string;
  fromRegion?: Region;
  toRegion?: Region;
}

export interface ItemFinancials {
  revenue: number;
  thirdPartyCost: number;
  vesselDaysRate?: number;
}

export interface ProspectItem {
  id: UUID;
  name: string;
  vesselId: UUID;
  line: Line;
  primaryRegion: Region;
  probability?: number;
  phases: Phase[];
  financials?: ItemFinancials;
  notes?: string;
}

export interface Scenario {
  id: UUID;
  name: string;
  createdAt: string;
  baseScenarioId?: UUID;
  includedItemIds: UUID[];
}

export interface PlannerSettings {
  currency: string;
  defaultProbabilities: Record<Line, number>;
  darkMode: boolean;
}

export interface PlannerStateSnapshot {
  vessels: Vessel[];
  items: ProspectItem[];
  scenarios: Scenario[];
  activeScenarioId: UUID;
  settings: PlannerSettings;
}
