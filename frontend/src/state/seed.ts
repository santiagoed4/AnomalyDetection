import { addMonths } from "date-fns";
import { createId } from "../utils/id";
import type { Phase, PlannerStateSnapshot, ProspectItem, Scenario, Vessel } from "../types";

function createPhase(
  type: Phase["type"],
  start: string,
  end: string,
  extras: Partial<Phase> = {}
): Phase {
  return {
    id: createId(),
    type,
    start,
    end,
    ...extras
  };
}

function createItem(partial: Partial<ProspectItem> & Pick<ProspectItem, "name" | "vesselId" | "line" | "primaryRegion">, phases: Phase[]): ProspectItem {
  return {
    id: createId(),
    probability: partial.probability,
    financials: partial.financials,
    notes: partial.notes,
    ...partial,
    phases
  } as ProspectItem;
}

const vessels: Vessel[] = [
  { id: createId(), name: "Aurora" },
  { id: createId(), name: "Endeavour" },
  { id: createId(), name: "Mariner" },
  { id: createId(), name: "Odyssey" }
];

const baselineStart = new Date(Date.UTC(new Date().getUTCFullYear(), 0, 1));

const items: ProspectItem[] = (() => {
  const arr: ProspectItem[] = [];
  const vessel = vessels[0];
  const start = baselineStart;
  arr.push(
    createItem(
      {
        name: "North Sea Wind Farm",
        vesselId: vessel.id,
        line: "Secured",
        primaryRegion: "Europe",
        financials: { revenue: 5400000, thirdPartyCost: 1200000 },
        probability: 1
      },
      [
        createPhase("Mobilization", start.toISOString(), addMonths(start, 1).toISOString(), {
          fromRegion: "America",
          toRegion: "Europe",
          label: "Transatlantic"
        }),
        createPhase(
          "Work",
          addMonths(start, 1).toISOString(),
          addMonths(start, 6).toISOString(),
          { label: "Installation" }
        )
      ]
    )
  );

  const medStart = addMonths(start, 4);
  arr.push(
    createItem(
      {
        name: "Mediterranean Cable Lay",
        vesselId: vessels[1].id,
        line: "CommercialBase",
        primaryRegion: "Mediterranean",
        probability: 0.7,
        financials: { revenue: 4200000, thirdPartyCost: 1600000 }
      },
      [
        createPhase(
          "Work",
          medStart.toISOString(),
          addMonths(medStart, 3).toISOString(),
          { label: "Cable Lay" }
        )
      ]
    )
  );

  const farEastStart = addMonths(start, 7);
  arr.push(
    createItem(
      {
        name: "Global Relay",
        vesselId: vessels[2].id,
        line: "Alternative",
        primaryRegion: "FarEast",
        probability: 0.3,
        financials: { revenue: 6800000, thirdPartyCost: 4500000 }
      },
      [
        createPhase("Mobilization", farEastStart.toISOString(), addMonths(farEastStart, 1).toISOString(), {
          fromRegion: "Europe",
          toRegion: "MiddleEast",
          label: "Transit to Middle East"
        }),
        createPhase(
          "Mobilization",
          addMonths(farEastStart, 1).toISOString(),
          addMonths(farEastStart, 2).toISOString(),
          {
            fromRegion: "MiddleEast",
            toRegion: "FarEast",
            label: "Transit to Far East"
          }
        ),
        createPhase(
          "Work",
          addMonths(farEastStart, 2).toISOString(),
          addMonths(farEastStart, 5).toISOString(),
          { label: "Relay Installation" }
        )
      ]
    )
  );

  const atlanticStart = addMonths(start, 10);
  arr.push(
    createItem(
      {
        name: "Atlantic Survey",
        vesselId: vessels[3].id,
        line: "Secured",
        primaryRegion: "Atlantic",
        probability: 1,
        financials: { revenue: 2600000, thirdPartyCost: 800000 }
      },
      [
        createPhase(
          "Work",
          atlanticStart.toISOString(),
          addMonths(atlanticStart, 2).toISOString(),
          { label: "Survey" }
        )
      ]
    )
  );

  const americaStart = addMonths(start, 12);
  arr.push(
    createItem(
      {
        name: "Gulf of Mexico Base",
        vesselId: vessels[0].id,
        line: "CommercialBase",
        primaryRegion: "America",
        probability: 0.7,
        financials: { revenue: 3200000, thirdPartyCost: 1100000 }
      },
      [
        createPhase(
          "Work",
          americaStart.toISOString(),
          addMonths(americaStart, 4).toISOString(),
          { label: "Maintenance" }
        )
      ]
    )
  );

  const ausStart = addMonths(start, 18);
  arr.push(
    createItem(
      {
        name: "Australia Pipeline",
        vesselId: vessels[1].id,
        line: "Secured",
        primaryRegion: "Australia",
        probability: 1,
        financials: { revenue: 7200000, thirdPartyCost: 2500000 }
      },
      [
        createPhase("Mobilization", ausStart.toISOString(), addMonths(ausStart, 1).toISOString(), {
          fromRegion: "Europe",
          toRegion: "Australia",
          label: "Mobilize"
        }),
        createPhase(
          "Work",
          addMonths(ausStart, 1).toISOString(),
          addMonths(ausStart, 5).toISOString(),
          { label: "Pipeline Install" }
        )
      ]
    )
  );

  const balticStart = addMonths(start, 20);
  arr.push(
    createItem(
      {
        name: "Baltic Maintenance",
        vesselId: vessels[2].id,
        line: "CommercialBase",
        primaryRegion: "Baltic",
        probability: 0.7,
        financials: { revenue: 1500000, thirdPartyCost: 500000 }
      },
      [
        createPhase(
          "Work",
          balticStart.toISOString(),
          addMonths(balticStart, 2).toISOString(),
          { label: "Inspection" }
        )
      ]
    )
  );

  const middleEastStart = addMonths(start, 24);
  arr.push(
    createItem(
      {
        name: "Middle East Expansion",
        vesselId: vessels[3].id,
        line: "Alternative",
        primaryRegion: "MiddleEast",
        probability: 0.3,
        financials: { revenue: 5600000, thirdPartyCost: 3000000 }
      },
      [
        createPhase("Mobilization", middleEastStart.toISOString(), addMonths(middleEastStart, 1).toISOString(), {
          fromRegion: "Atlantic",
          toRegion: "MiddleEast",
          label: "Mobilize"
        }),
        createPhase(
          "Work",
          addMonths(middleEastStart, 1).toISOString(),
          addMonths(middleEastStart, 4).toISOString(),
          { label: "Construction" }
        )
      ]
    )
  );

  return arr;
})();

const baselineScenario: Scenario = {
  id: createId(),
  name: "Baseline",
  createdAt: new Date().toISOString(),
  includedItemIds: items.map((item) => item.id)
};

export default function seed(): PlannerStateSnapshot {
  return {
    vessels,
    items,
    scenarios: [baselineScenario],
    activeScenarioId: baselineScenario.id,
    settings: {
      currency: "USD",
      defaultProbabilities: {
        Secured: 1,
        CommercialBase: 0.7,
        Alternative: 0.3
      },
      darkMode: true
    }
  };
}
