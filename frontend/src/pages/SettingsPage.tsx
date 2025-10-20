import { useState } from "react";
import { usePlannerStore } from "../state/store";
import type { Line } from "../types";

const lines: Line[] = ["Secured", "CommercialBase", "Alternative"];

export default function SettingsPage() {
  const { settings, updateSettings, vessels } = usePlannerStore();
  const [currency, setCurrency] = useState(settings.currency);
  const [probabilities, setProbabilities] = useState({ ...settings.defaultProbabilities });
  const [darkMode, setDarkMode] = useState(settings.darkMode);

  const save = () => {
    updateSettings({ currency, defaultProbabilities: probabilities, darkMode });
  };

  return (
    <div className="h-full overflow-auto p-6">
      <h1 className="text-xl font-semibold">Settings</h1>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded border border-white/10 bg-slate-900/60 p-4">
          <h2 className="text-lg font-semibold">Portfolio</h2>
          <div className="mt-4 space-y-4 text-sm">
            <label className="block">
              <span className="text-xs uppercase tracking-wide text-slate-400">Currency</span>
              <input
                className="mt-1 w-full rounded border border-white/10 bg-slate-900 px-3 py-2"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              />
            </label>
            <label className="flex items-center gap-2 text-xs uppercase tracking-wide text-slate-400">
              <input
                type="checkbox"
                checked={darkMode}
                onChange={(e) => setDarkMode(e.target.checked)}
              />
              Dark mode
            </label>
          </div>
        </section>
        <section className="rounded border border-white/10 bg-slate-900/60 p-4">
          <h2 className="text-lg font-semibold">Default probabilities</h2>
          <div className="mt-4 space-y-3 text-sm">
            {lines.map((line) => (
              <label key={line} className="block">
                <span className="text-xs uppercase tracking-wide text-slate-400">{line}</span>
                <input
                  type="number"
                  className="mt-1 w-full rounded border border-white/10 bg-slate-900 px-3 py-2"
                  value={probabilities[line]}
                  step="0.05"
                  min={0}
                  max={1}
                  onChange={(e) =>
                    setProbabilities((prev) => ({ ...prev, [line]: Number(e.target.value) }))
                  }
                />
              </label>
            ))}
          </div>
        </section>
      </div>
      <div className="mt-6 rounded border border-white/10 bg-slate-900/60 p-4">
        <h2 className="text-lg font-semibold">Vessels</h2>
        <ul className="mt-2 space-y-2 text-sm">
          {vessels.map((vessel) => (
            <li key={vessel.id} className="rounded border border-white/10 bg-slate-950/60 p-3">
              {vessel.name}
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-6 flex justify-end">
        <button className="rounded bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-400" onClick={save}>
          Save settings
        </button>
      </div>
    </div>
  );
}
