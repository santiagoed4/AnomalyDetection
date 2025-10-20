import { useMemo, useState } from "react";
import TimelineCanvas from "../components/TimelineCanvas";
import AddProspectModal from "../components/AddProspectModal";
import ProspectDrawer from "../components/ProspectDrawer";
import LegendFilters from "../components/LegendFilters";
import ScenarioToolbar from "../components/ScenarioToolbar";
import { usePlannerStore } from "../state/store";
import type { Line, Region } from "../types";

const allRegions: Region[] = [
  "Europe",
  "America",
  "FarEast",
  "Mediterranean",
  "Australia",
  "MiddleEast",
  "Baltic",
  "Atlantic"
];
const allLines: Line[] = ["Secured", "CommercialBase", "Alternative"];

export default function TimelinePage() {
  const { items, vessels, scenarios, activeScenarioId, moveItem, undo, redo, canUndo, canRedo } =
    usePlannerStore();
  const [selectedItemId, setSelectedItemId] = useState<string | undefined>();
  const [expected, setExpected] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedRegions, setSelectedRegions] = useState<Region[]>(allRegions);
  const [selectedLines, setSelectedLines] = useState<Line[]>(allLines);

  const activeScenario = scenarios.find((scenario) => scenario.id === activeScenarioId);
  const scenarioItems = useMemo(() => {
    const included = new Set(activeScenario?.includedItemIds ?? []);
    return items.filter((item) => included.has(item.id));
  }, [items, activeScenario]);

  const filteredItems = useMemo(
    () =>
      scenarioItems.filter(
        (item) => selectedRegions.includes(item.primaryRegion) && selectedLines.includes(item.line)
      ),
    [scenarioItems, selectedRegions, selectedLines]
  );

  const selectedItem = filteredItems.find((item) => item.id === selectedItemId);

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <header className="border-b border-white/5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <ScenarioToolbar onExpectedChange={setExpected} expected={expected} />
          <div className="flex gap-2">
            <button
              className="rounded border border-white/20 px-4 py-2 text-sm hover:bg-white/10"
              onClick={() => setModalOpen(true)}
            >
              + Add Prospect
            </button>
            <button
              className="rounded border border-white/20 px-4 py-2 text-sm hover:bg-white/10 disabled:opacity-40"
              onClick={undo}
              disabled={!canUndo}
            >
              Undo
            </button>
            <button
              className="rounded border border-white/20 px-4 py-2 text-sm hover:bg-white/10 disabled:opacity-40"
              onClick={redo}
              disabled={!canRedo}
            >
              Redo
            </button>
          </div>
        </div>
        <div className="mt-6">
          <LegendFilters
            regions={allRegions}
            selectedRegions={selectedRegions}
            onRegionsChange={setSelectedRegions}
            selectedLines={selectedLines}
            onLinesChange={setSelectedLines}
          />
        </div>
      </header>
      <main className="relative flex-1 overflow-hidden">
        <TimelineCanvas
          vessels={vessels}
          items={filteredItems}
          selectedItemId={selectedItemId}
          onSelectItem={setSelectedItemId}
          onMoveItem={moveItem}
          filteredRegions={selectedRegions}
          filteredLines={selectedLines}
        />
        {selectedItem && (
          <ProspectDrawer
            item={selectedItem}
            vessels={vessels}
            onClose={() => setSelectedItemId(undefined)}
            expectedValues={expected}
          />
        )}
      </main>
      <AddProspectModal open={modalOpen} onClose={() => setModalOpen(false)} vessels={vessels} />
    </div>
  );
}
