import { useMemo, useState } from "react";
import type { Phase, PhaseType, ProspectItem, Region, Vessel } from "../types";
import { usePlannerStore } from "../state/store";
import { aggregateByYear, calculateItemBreakdown } from "../lib/metrics";
import { addDays, formatISO } from "date-fns";
import { createId } from "../utils/id";

interface ProspectDrawerProps {
  item: ProspectItem;
  vessels: Vessel[];
  onClose: () => void;
  expectedValues: boolean;
}

const regions: Region[] = [
  "Europe",
  "America",
  "FarEast",
  "Mediterranean",
  "Australia",
  "MiddleEast",
  "Baltic",
  "Atlantic"
];

const lines = ["Secured", "CommercialBase", "Alternative"] as const;
const phaseTypes: PhaseType[] = ["Work", "Mobilization"];

export default function ProspectDrawer({ item, vessels, onClose, expectedValues }: ProspectDrawerProps) {
  const { upsertItem, deleteItem, addPhaseToItem, updatePhase, removePhase, settings } = usePlannerStore();
  const [draft, setDraft] = useState<ProspectItem>(item);

  const metrics = useMemo(() => calculateItemBreakdown(draft, { expectedValues }), [draft, expectedValues]);
  const byYear = useMemo(() => aggregateByYear([draft], { expectedValues }), [draft, expectedValues]);

  const handleChange = (key: keyof ProspectItem, value: unknown) => {
    setDraft((prev) => ({ ...prev, [key]: value } as ProspectItem));
  };

  const handleFinancialChange = (key: "revenue" | "thirdPartyCost" | "vesselDaysRate", value: number) => {
    setDraft((prev) => ({
      ...prev,
      financials: {
        revenue: prev.financials?.revenue ?? 0,
        thirdPartyCost: prev.financials?.thirdPartyCost ?? 0,
        vesselDaysRate: prev.financials?.vesselDaysRate,
        ...prev.financials,
        [key]: value
      }
    }));
  };

  const save = () => {
    upsertItem({ ...draft, probability: draft.probability ?? settings.defaultProbabilities[draft.line] });
    onClose();
  };

  const addPhase = (type: PhaseType) => {
    const newPhase: Phase = {
      id: createId(),
      type,
      start: draft.phases[draft.phases.length - 1]?.end ?? formatISO(new Date(), { representation: "complete" }),
      end: formatISO(addDays(new Date(), 7), { representation: "complete" }),
      fromRegion: type === "Mobilization" ? draft.primaryRegion : undefined,
      toRegion: type === "Mobilization" ? draft.primaryRegion : undefined
    };
    setDraft((prev) => ({ ...prev, phases: [...prev.phases, newPhase] }));
    addPhaseToItem(draft.id, newPhase);
  };

  const updatePhaseField = (phaseId: string, patch: Partial<Phase>) => {
    setDraft((prev) => ({
      ...prev,
      phases: prev.phases.map((phase) => (phase.id === phaseId ? { ...phase, ...patch } : phase))
    }));
    updatePhase(draft.id, phaseId, patch);
  };

  const removePhaseItem = (phaseId: string) => {
    setDraft((prev) => ({ ...prev, phases: prev.phases.filter((phase) => phase.id !== phaseId) }));
    removePhase(draft.id, phaseId);
  };

  const deleteAndClose = () => {
    deleteItem(draft.id);
    onClose();
  };

  return (
    <aside className="fixed right-0 top-0 h-full w-[420px] overflow-y-auto border-l border-white/10 bg-slate-950/95 p-6 backdrop-blur">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">{item.name}</h2>
        <button className="text-sm text-slate-400 hover:text-white" onClick={onClose}>
          Close
        </button>
      </div>

      <div className="mt-6 space-y-4 text-sm">
        <div>
          <label className="block text-xs uppercase tracking-wide text-slate-400">Name</label>
          <input
            className="mt-1 w-full rounded border border-white/10 bg-slate-900 px-3 py-2"
            value={draft.name}
            onChange={(e) => handleChange("name", e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs uppercase tracking-wide text-slate-400">Vessel</label>
            <select
              className="mt-1 w-full rounded border border-white/10 bg-slate-900 px-3 py-2"
              value={draft.vesselId}
              onChange={(e) => handleChange("vesselId", e.target.value)}
            >
              {vessels.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wide text-slate-400">Confidence Line</label>
            <select
              className="mt-1 w-full rounded border border-white/10 bg-slate-900 px-3 py-2"
              value={draft.line}
              onChange={(e) => handleChange("line", e.target.value)}
            >
              {lines.map((line) => (
                <option key={line} value={line}>
                  {line}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs uppercase tracking-wide text-slate-400">Primary Region</label>
            <select
              className="mt-1 w-full rounded border border-white/10 bg-slate-900 px-3 py-2"
              value={draft.primaryRegion}
              onChange={(e) => handleChange("primaryRegion", e.target.value)}
            >
              {regions.map((region) => (
                <option key={region} value={region}>
                  {region}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wide text-slate-400">Probability</label>
            <input
              type="number"
              step="0.05"
              min={0}
              max={1}
              className="mt-1 w-full rounded border border-white/10 bg-slate-900 px-3 py-2"
              value={draft.probability ?? settings.defaultProbabilities[draft.line]}
              onChange={(e) => handleChange("probability", Number(e.target.value))}
            />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <NumberField
            label="Revenue"
            value={draft.financials?.revenue ?? 0}
            onChange={(value) => handleFinancialChange("revenue", value)}
          />
          <NumberField
            label="3rd Party Cost"
            value={draft.financials?.thirdPartyCost ?? 0}
            onChange={(value) => handleFinancialChange("thirdPartyCost", value)}
          />
          <NumberField
            label="Vessel Day Rate"
            value={draft.financials?.vesselDaysRate ?? 0}
            onChange={(value) => handleFinancialChange("vesselDaysRate", value)}
          />
        </div>

        <section>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Phases</h3>
            <div className="space-x-2">
              {phaseTypes.map((type) => (
                <button
                  key={type}
                  className="rounded border border-white/20 px-2 py-1 text-xs hover:bg-white/10"
                  onClick={() => addPhase(type)}
                  type="button"
                >
                  + {type}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-2 space-y-2">
            {draft.phases.map((phase) => (
              <div key={phase.id} className="rounded border border-white/10 bg-slate-900/60 p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">{phase.type}</span>
                  <button
                    type="button"
                    className="text-slate-400 hover:text-red-400"
                    onClick={() => removePhaseItem(phase.id)}
                  >
                    Remove
                  </button>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                  <label className="space-y-1">
                    <span className="block text-[10px] uppercase tracking-wide text-slate-400">Start</span>
                    <input
                      type="datetime-local"
                      className="w-full rounded border border-white/10 bg-slate-950 px-2 py-1"
                      value={phase.start.slice(0, 16)}
                      onChange={(e) => updatePhaseField(phase.id, { start: new Date(e.target.value).toISOString() })}
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="block text-[10px] uppercase tracking-wide text-slate-400">End</span>
                    <input
                      type="datetime-local"
                      className="w-full rounded border border-white/10 bg-slate-950 px-2 py-1"
                      value={phase.end.slice(0, 16)}
                      onChange={(e) => updatePhaseField(phase.id, { end: new Date(e.target.value).toISOString() })}
                    />
                  </label>
                  {phase.type === "Mobilization" && (
                    <>
                      <label className="space-y-1">
                        <span className="block text-[10px] uppercase tracking-wide text-slate-400">From</span>
                        <select
                          className="w-full rounded border border-white/10 bg-slate-950 px-2 py-1"
                          value={phase.fromRegion ?? draft.primaryRegion}
                          onChange={(e) => updatePhaseField(phase.id, { fromRegion: e.target.value as Region })}
                        >
                          {regions.map((region) => (
                            <option key={region} value={region}>
                              {region}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="block text-[10px] uppercase tracking-wide text-slate-400">To</span>
                        <select
                          className="w-full rounded border border-white/10 bg-slate-950 px-2 py-1"
                          value={phase.toRegion ?? draft.primaryRegion}
                          onChange={(e) => updatePhaseField(phase.id, { toRegion: e.target.value as Region })}
                        >
                          {regions.map((region) => (
                            <option key={region} value={region}>
                              {region}
                            </option>
                          ))}
                        </select>
                      </label>
                    </>
                  )}
                </div>
                <div className="mt-2 text-[10px] text-slate-400">
                  {phase.label && <span className="mr-2">{phase.label}</span>}
                  <span>
                    {new Date(phase.start).toLocaleDateString()} → {new Date(phase.end).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h3 className="text-sm font-semibold">Metrics</h3>
          <dl className="mt-2 grid grid-cols-2 gap-2 text-xs">
            <Metric label="Work days" value={metrics.workDays} />
            <Metric label="Mobilization days" value={metrics.mobilizationDays} />
            <Metric label="Vessel days" value={metrics.vesselDaysTotal} />
            <Metric label="Revenue" value={metrics.revenue} isCurrency />
            <Metric label="Third-party cost" value={metrics.thirdPartyCost} isCurrency />
            <Metric label="Profit" value={metrics.profit} isCurrency />
            <Metric label="Contribution margin" value={metrics.contributionMargin * 100} suffix="%" />
          </dl>

          <div className="mt-4">
            <h4 className="text-xs uppercase tracking-wide text-slate-400">Per year</h4>
            <table className="mt-2 w-full text-[11px]">
              <thead className="text-slate-400">
                <tr>
                  <th className="text-left">Year</th>
                  <th className="text-right">Work</th>
                  <th className="text-right">Mob</th>
                  <th className="text-right">Revenue</th>
                  <th className="text-right">Profit</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(byYear).map(([year, vesselMap]) => {
                  const metrics = vesselMap[draft.vesselId];
                  if (!metrics) return null;
                  return (
                    <tr key={year} className="border-t border-white/5">
                      <td>{year}</td>
                      <td className="text-right">{metrics.workDays.toFixed(1)}</td>
                      <td className="text-right">{metrics.mobilizationDays.toFixed(1)}</td>
                      <td className="text-right">{metrics.revenue.toFixed(0)}</td>
                      <td className="text-right">{metrics.profit.toFixed(0)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <div className="flex items-center justify-between pt-4">
          <button
            className="rounded border border-red-400/40 px-3 py-2 text-xs text-red-400 hover:bg-red-400/10"
            onClick={deleteAndClose}
            type="button"
          >
            Delete
          </button>
          <div className="space-x-2">
            <button
              className="rounded border border-white/20 px-3 py-2 text-xs hover:bg-white/10"
              onClick={onClose}
              type="button"
            >
              Cancel
            </button>
            <button
              className="rounded bg-indigo-500 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-400"
              onClick={save}
              type="button"
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className="space-y-1 text-xs">
      <span className="block text-[10px] uppercase tracking-wide text-slate-400">{label}</span>
      <input
        type="number"
        className="w-full rounded border border-white/10 bg-slate-900 px-3 py-2"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

function Metric({
  label,
  value,
  suffix,
  isCurrency
}: {
  label: string;
  value: number;
  suffix?: string;
  isCurrency?: boolean;
}) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wide text-slate-400">{label}</div>
      <div className="text-xs font-semibold">
        {isCurrency ? `$${value.toLocaleString()}` : value.toFixed(1)}
        {suffix}
      </div>
    </div>
  );
}
