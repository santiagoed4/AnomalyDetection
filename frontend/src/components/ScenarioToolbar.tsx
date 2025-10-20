import { useState } from "react";
import { usePlannerStore } from "../state/store";

interface ScenarioToolbarProps {
  onExpectedChange?: (expected: boolean) => void;
  expected?: boolean;
}

export default function ScenarioToolbar({ onExpectedChange, expected }: ScenarioToolbarProps) {
  const { scenarios, activeScenarioId, setActiveScenario, addScenario } = usePlannerStore();
  const [newScenarioName, setNewScenarioName] = useState("Scenario Copy");

  const duplicateScenario = () => {
    if (!newScenarioName.trim()) return;
    addScenario(newScenarioName);
    setNewScenarioName("Scenario Copy");
  };

  return (
    <div className="flex flex-wrap items-center gap-4">
      <label className="flex items-center gap-2 text-sm text-slate-300">
        Scenario
        <select
          className="rounded border border-white/10 bg-slate-900 px-3 py-2 text-sm"
          value={activeScenarioId}
          onChange={(e) => setActiveScenario(e.target.value)}
        >
          {scenarios.map((scenario) => (
            <option key={scenario.id} value={scenario.id}>
              {scenario.name}
            </option>
          ))}
        </select>
      </label>
      <div className="flex items-center gap-2 text-sm">
        <input
          className="rounded border border-white/10 bg-slate-900 px-2 py-1 text-sm"
          value={newScenarioName}
          onChange={(e) => setNewScenarioName(e.target.value)}
        />
        <button
          className="rounded border border-white/20 px-3 py-1 text-xs uppercase tracking-wide hover:bg-white/10"
          onClick={duplicateScenario}
          type="button"
        >
          Duplicate
        </button>
      </div>
      {typeof expected === "boolean" && onExpectedChange && (
        <label className="flex items-center gap-2 text-xs uppercase tracking-wide text-slate-400">
          <input
            type="checkbox"
            checked={expected}
            onChange={(e) => onExpectedChange(e.target.checked)}
          />
          Expected values
        </label>
      )}
    </div>
  );
}
