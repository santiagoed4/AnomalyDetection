import { addMonths } from "date-fns";
import { randomUUID } from "crypto";
import type { Phase, PlannerStateSnapshot, ProspectItem, Scenario, Vessel } from "./types";

function createPhase(type: Phase["type"], start: Date, end: Date, extras: Partial<Phase> = {}): Phase {
  return {
    id: randomUUID(),
    type,
    start: start.toISOString(),
    end: end.toISOString(),
    ...extras
  };
}

function createItem(
  partial: Partial<ProspectItem> & Pick<ProspectItem, "name" | "vesselId" | "line" | "primaryRegion">,
  phases: Phase[]
): ProspectItem {
  return {
    id: randomUUID(),
    probability: partial.probability,
    financials: partial.financials,
    notes: partial.notes,
    ...partial,
    phases
  } as ProspectItem;
}

export default function seedData(): PlannerStateSnapshot {
  const vessels: Vessel[] = [
    { id: randomUUID(), name: "Aurora" },
    { id: randomUUID(), name: "Endeavour" },
    { id: randomUUID(), name: "Mariner" },
    { id: randomUUID(), name: "Odyssey" }
  ];

  const baselineStart = new Date(Date.UTC(new Date().getUTCFullYear(), 0, 1));
  const items: ProspectItem[] = [];

  items.push(
    createItem(
      {
        name: "North Sea Wind Farm",
        vesselId: vessels[0].id,
        line: "Secured",
        primaryRegion: "Europe",
        probability: 1,
        financials: { revenue: 5400000, thirdPartyCost: 1200000 }
      },
      [
        createPhase("Mobilization", baselineStart, addMonths(baselineStart, 1), {
          fromRegion: "America",
          toRegion: "Europe",
          label: "Transatlantic"
        }),
        createPhase("Work", addMonths(baselineStart, 1), addMonths(baselineStart, 6), { label: "Installation" })
      ]
    )
  );

  const medStart = addMonths(baselineStart, 4);
  items.push(
    createItem(
      {
        name: "Mediterranean Cable Lay",
        vesselId: vessels[1].id,
        line: "CommercialBase",
        primaryRegion: "Mediterranean",
        probability: 0.7,
        financials: { revenue: 4200000, thirdPartyCost: 1600000 }
      },
      [createPhase("Work", medStart, addMonths(medStart, 3), { label: "Cable Lay" })]
    )
  );

  const farEastStart = addMonths(baselineStart, 7);
  items.push(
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
        createPhase("Mobilization", farEastStart, addMonths(farEastStart, 1), {
          fromRegion: "Europe",
          toRegion: "MiddleEast",
          label: "Transit to Middle East"
        }),
        createPhase("Mobilization", addMonths(farEastStart, 1), addMonths(farEastStart, 2), {
          fromRegion: "MiddleEast",
          toRegion: "FarEast",
          label: "Transit to Far East"
        }),
        createPhase("Work", addMonths(farEastStart, 2), addMonths(farEastStart, 5), { label: "Relay Installation" })
      ]
    )
  );

  const atlanticStart = addMonths(baselineStart, 10);
  items.push(
    createItem(
      {
        name: "Atlantic Survey",
        vesselId: vessels[3].id,
        line: "Secured",
        primaryRegion: "Atlantic",
        probability: 1,
        financials: { revenue: 2600000, thirdPartyCost: 800000 }
      },
      [createPhase("Work", atlanticStart, addMonths(atlanticStart, 2), { label: "Survey" })]
    )
  );

  const americaStart = addMonths(baselineStart, 12);
  items.push(
    createItem(
      {
        name: "Gulf of Mexico Base",
        vesselId: vessels[0].id,
        line: "CommercialBase",
        primaryRegion: "America",
        probability: 0.7,
        financials: { revenue: 3200000, thirdPartyCost: 1100000 }
      },
      [createPhase("Work", americaStart, addMonths(americaStart, 4), { label: "Maintenance" })]
    )
  );

  const ausStart = addMonths(baselineStart, 18);
  items.push(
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
        createPhase("Mobilization", ausStart, addMonths(ausStart, 1), {
          fromRegion: "Europe",
          toRegion: "Australia",
          label: "Mobilize"
        }),
        createPhase("Work", addMonths(ausStart, 1), addMonths(ausStart, 5), { label: "Pipeline Install" })
      ]
    )
  );

  const balticStart = addMonths(baselineStart, 20);
  items.push(
    createItem(
      {
        name: "Baltic Maintenance",
        vesselId: vessels[2].id,
        line: "CommercialBase",
        primaryRegion: "Baltic",
        probability: 0.7,
        financials: { revenue: 1500000, thirdPartyCost: 500000 }
      },
      [createPhase("Work", balticStart, addMonths(balticStart, 2), { label: "Inspection" })]
    )
  );

  const middleEastStart = addMonths(baselineStart, 24);
  items.push(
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
        createPhase("Mobilization", middleEastStart, addMonths(middleEastStart, 1), {
          fromRegion: "Atlantic",
          toRegion: "MiddleEast",
          label: "Mobilize"
        }),
        createPhase("Work", addMonths(middleEastStart, 1), addMonths(middleEastStart, 4), { label: "Construction" })
      ]
    )
  );

  const baselineScenario: Scenario = {
    id: randomUUID(),
    name: "Baseline",
    createdAt: new Date().toISOString(),
    includedItemIds: items.map((item) => item.id)
  };

  return {
    vessels,
    items,
    scenarios: [baselineScenario],
    activeScenarioId: baselineScenario.id,
    settings: {
      currency: "USD",
      defaultProbabilities: { Secured: 1, CommercialBase: 0.7, Alternative: 0.3 },
      darkMode: true
    }
  };
}
