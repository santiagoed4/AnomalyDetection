const storageKey = 'portfolio-planner-state-v1';
const storage = typeof globalThis !== 'undefined' && globalThis.localStorage
  ? globalThis.localStorage
  : {
      getItem() {
        return null;
      },
      setItem() {},
      removeItem() {}
    };

export const regions = [
  'Europe',
  'America',
  'FarEast',
  'Mediterranean',
  'Australia',
  'MiddleEast',
  'Baltic',
  'Atlantic'
];

export const regionColors = {
  Europe: '#2563eb',
  America: '#dc2626',
  FarEast: '#f59e0b',
  Mediterranean: '#10b981',
  Australia: '#9333ea',
  MiddleEast: '#f97316',
  Baltic: '#22d3ee',
  Atlantic: '#64748b'
};

export const lines = ['Secured', 'CommercialBase', 'Alternative'];
export const lineLabels = {
  Secured: 'Secured',
  CommercialBase: 'Commercial Base',
  Alternative: 'Alternative'
};

export const lineBadges = {
  Secured: 'S',
  CommercialBase: 'CB',
  Alternative: 'ALT'
};

const lineProbabilities = {
  Secured: 1,
  CommercialBase: 0.7,
  Alternative: 0.3
};

export const vessels = [
  { id: 'vsl-1', name: 'Aurora Explorer' },
  { id: 'vsl-2', name: 'Nordic Pioneer' },
  { id: 'vsl-3', name: 'Pacific Voyager' },
  { id: 'vsl-4', name: 'Atlantic Sentinel' }
];

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function iso(year, month, day) {
  const dt = new Date(Date.UTC(year, month - 1, day));
  return dt.toISOString().slice(0, 10);
}

const defaultItems = [
  {
    id: 'item-1',
    name: 'Wind Farm Array Europe',
    vesselId: 'vsl-1',
    line: 'Secured',
    primaryRegion: 'Europe',
    probability: 1,
    phases: [
      { id: 'ph-1', type: 'Mobilization', label: 'Transit from Atlantic', start: iso(2024, 1, 3), end: iso(2024, 1, 20), fromRegion: 'Atlantic', toRegion: 'Europe' },
      { id: 'ph-2', type: 'Work', label: 'Array Installation', start: iso(2024, 1, 20), end: iso(2024, 5, 1) }
    ],
    financials: { revenue: 18500000, thirdPartyCost: 5200000, vesselDaysRate: 95000 },
    notes: 'Priority client. Weather contingency included.'
  },
  {
    id: 'item-2',
    name: 'Mediterranean Subsea Tie-back',
    vesselId: 'vsl-2',
    line: 'CommercialBase',
    primaryRegion: 'Mediterranean',
    phases: [
      { id: 'ph-3', type: 'Work', label: 'Tie-back Ops', start: iso(2024, 6, 5), end: iso(2024, 9, 12) }
    ],
    financials: { revenue: 13200000, thirdPartyCost: 4800000 },
    notes: 'Awaiting final contract signature.'
  },
  {
    id: 'item-3',
    name: 'Middle East Cable Lay',
    vesselId: 'vsl-3',
    line: 'Secured',
    primaryRegion: 'MiddleEast',
    phases: [
      { id: 'ph-4', type: 'Mobilization', label: 'Europe → Middle East', start: iso(2024, 2, 10), end: iso(2024, 3, 2), fromRegion: 'Europe', toRegion: 'MiddleEast' },
      { id: 'ph-5', type: 'Work', label: 'Cable Lay', start: iso(2024, 3, 2), end: iso(2024, 7, 18) },
      { id: 'ph-6', type: 'Mobilization', label: 'Middle East → Far East', start: iso(2024, 7, 18), end: iso(2024, 8, 6), fromRegion: 'MiddleEast', toRegion: 'FarEast' }
    ],
    financials: { revenue: 21400000, thirdPartyCost: 6200000 },
    notes: 'Includes Far East redeployment.'
  },
  {
    id: 'item-4',
    name: 'Baltic Offshore Support',
    vesselId: 'vsl-4',
    line: 'Alternative',
    primaryRegion: 'Baltic',
    phases: [
      { id: 'ph-7', type: 'Work', label: 'Support Ops', start: iso(2025, 4, 15), end: iso(2025, 7, 22) }
    ],
    financials: { revenue: 7800000, thirdPartyCost: 4200000 }
  },
  {
    id: 'item-5',
    name: 'American Decom Campaign',
    vesselId: 'vsl-1',
    line: 'CommercialBase',
    primaryRegion: 'America',
    phases: [
      { id: 'ph-8', type: 'Mobilization', label: 'Europe → America', start: iso(2025, 8, 2), end: iso(2025, 8, 28), fromRegion: 'Europe', toRegion: 'America' },
      { id: 'ph-9', type: 'Work', label: 'Decommissioning', start: iso(2025, 8, 28), end: iso(2026, 1, 20) }
    ],
    financials: { revenue: 16600000, thirdPartyCost: 7300000 }
  },
  {
    id: 'item-6',
    name: 'Australia Floating Wind Prep',
    vesselId: 'vsl-2',
    line: 'Alternative',
    primaryRegion: 'Australia',
    phases: [
      { id: 'ph-10', type: 'Work', label: 'Survey & Prep', start: iso(2026, 2, 12), end: iso(2026, 5, 10) }
    ],
    financials: { revenue: 9200000, thirdPartyCost: 3100000 }
  },
  {
    id: 'item-7',
    name: 'Atlantic Maintenance',
    vesselId: 'vsl-3',
    line: 'Secured',
    primaryRegion: 'Atlantic',
    phases: [
      { id: 'ph-11', type: 'Work', label: 'Maintenance Window', start: iso(2025, 11, 2), end: iso(2026, 2, 14) }
    ],
    financials: { revenue: 5600000, thirdPartyCost: 2100000 }
  },
  {
    id: 'item-8',
    name: 'Far East Expansion',
    vesselId: 'vsl-4',
    line: 'CommercialBase',
    primaryRegion: 'FarEast',
    phases: [
      { id: 'ph-12', type: 'Mobilization', label: 'Baltic → Far East', start: iso(2024, 10, 1), end: iso(2024, 11, 10), fromRegion: 'Baltic', toRegion: 'FarEast' },
      { id: 'ph-13', type: 'Work', label: 'Expansion Works', start: iso(2024, 11, 10), end: iso(2025, 3, 5) }
    ],
    financials: { revenue: 14200000, thirdPartyCost: 5200000 }
  }
];

const defaultScenarios = [
  {
    id: 'base',
    name: 'Baseline',
    include: Object.fromEntries(defaultItems.map((item) => [item.id, true]))
  }
];

function loadState() {
  try {
    const raw = storage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed;
  } catch (err) {
    console.warn('Failed to load state from storage', err);
    return null;
  }
}

function persistState(state) {
  try {
    storage.setItem(storageKey, JSON.stringify(state));
  } catch (err) {
    console.warn('Failed to persist state', err);
  }
}

const listeners = new Set();

let state = loadState() ?? {
  vessels: structuredClone(vessels),
  items: structuredClone(defaultItems),
  scenarios: structuredClone(defaultScenarios),
  selectedScenarioId: 'base',
  expectedMode: false,
  viewStart: todayISO(),
  zoom: 1
};

function emit() {
  persistState(state);
  for (const listener of listeners) {
    listener(getState());
  }
}

export function getState() {
  return JSON.parse(JSON.stringify(state));
}

export function subscribe(listener) {
  listeners.add(listener);
  listener(getState());
  return () => listeners.delete(listener);
}

export function setView(options) {
  state.viewStart = options.viewStart ?? state.viewStart;
  state.zoom = options.zoom ?? state.zoom;
  emit();
}

export function setExpectedMode(enabled) {
  state.expectedMode = enabled;
  emit();
}

export function selectScenario(id) {
  state.selectedScenarioId = id;
  emit();
}

export function duplicateScenario() {
  const current = getCurrentScenario();
  const id = `scenario-${Date.now().toString(36)}`;
  const clone = {
    id,
    name: `${current.name} Copy`,
    include: { ...current.include }
  };
  state.scenarios.push(clone);
  state.selectedScenarioId = id;
  emit();
  return clone;
}

export function updateScenario(id, updates) {
  const scenario = state.scenarios.find((s) => s.id === id);
  if (!scenario) return;
  Object.assign(scenario, updates);
  emit();
}

export function getCurrentScenario() {
  return state.scenarios.find((s) => s.id === state.selectedScenarioId) ?? state.scenarios[0];
}

export function upsertProspect(prospect) {
  const idx = state.items.findIndex((it) => it.id === prospect.id);
  if (idx >= 0) {
    state.items[idx] = prospect;
  } else {
    state.items.push(prospect);
    for (const scenario of state.scenarios) {
      scenario.include[prospect.id] = scenario.id === state.selectedScenarioId;
    }
  }
  emit();
}

export function deleteProspect(id) {
  state.items = state.items.filter((item) => item.id !== id);
  for (const scenario of state.scenarios) {
    delete scenario.include[id];
  }
  emit();
}

export function toggleProspectInScenario(scenarioId, itemId, included) {
  const scenario = state.scenarios.find((s) => s.id === scenarioId);
  if (!scenario) return;
  scenario.include[itemId] = included;
  emit();
}

export function getProbabilityForItem(item) {
  if (typeof item.probability === 'number') return item.probability;
  return lineProbabilities[item.line] ?? 1;
}

export function resetState() {
  state = {
    vessels: structuredClone(vessels),
    items: structuredClone(defaultItems),
    scenarios: structuredClone(defaultScenarios),
    selectedScenarioId: 'base',
    expectedMode: false,
    viewStart: todayISO(),
    zoom: 1
  };
  emit();
}

export function generateId(prefix) {
  return `${prefix}-${crypto.randomUUID()}`;
}

export function reorderProspect(id, updates) {
  const item = state.items.find((it) => it.id === id);
  if (!item) return;
  Object.assign(item, updates);
  emit();
}

export function getScenarioItems() {
  const current = getCurrentScenario();
  return state.items.filter((item) => current.include[item.id]);
}

export function getScenarioById(id) {
  return state.scenarios.find((s) => s.id === id);
}

export function renameScenario(id, name) {
  const scenario = state.scenarios.find((s) => s.id === id);
  if (!scenario) return;
  scenario.name = name;
  emit();
}

export function getScenarios() {
  return state.scenarios.map((scenario) => ({ ...scenario, include: { ...scenario.include } }));
}

export function getAllItems() {
  return getState().items;
}

export function ensureProbability(item) {
  if (typeof item.probability === 'number' && !Number.isNaN(item.probability)) {
    return item.probability;
  }
  return getProbabilityForItem(item);
}

export function normalizePhase(phase) {
  return {
    id: phase.id ?? generateId('phase'),
    type: phase.type ?? 'Work',
    label: phase.label ?? '',
    start: phase.start,
    end: phase.end,
    fromRegion: phase.fromRegion,
    toRegion: phase.toRegion
  };
}

export function normalizeProspect(data) {
  return {
    id: data.id ?? generateId('item'),
    name: data.name,
    vesselId: data.vesselId,
    line: data.line,
    primaryRegion: data.primaryRegion,
    probability: typeof data.probability === 'number' ? data.probability : undefined,
    phases: data.phases.map(normalizePhase),
    financials: data.financials
      ? {
          revenue: Number(data.financials.revenue ?? 0),
          thirdPartyCost: Number(data.financials.thirdPartyCost ?? 0),
          vesselDaysRate: data.financials.vesselDaysRate != null ? Number(data.financials.vesselDaysRate) : undefined
        }
      : undefined,
    notes: data.notes ?? ''
  };
}
