import { useState } from "react";
import type { Line, Phase, PhaseType, ProspectItem, Region, Vessel } from "../types";
import { usePlannerStore } from "../state/store";
import { createId } from "../utils/id";
import { addDays, formatISO } from "date-fns";

interface AddProspectModalProps {
  open: boolean;
  onClose: () => void;
  vessels: Vessel[];
}

const lines: Line[] = ["Secured", "CommercialBase", "Alternative"];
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

const phaseTypes: PhaseType[] = ["Work", "Mobilization"];

export default function AddProspectModal({ open, onClose, vessels }: AddProspectModalProps) {
  const { upsertItem, settings } = usePlannerStore();
  const [name, setName] = useState("");
  const [line, setLine] = useState<Line>("Secured");
  const [region, setRegion] = useState<Region>("Europe");
  const [vesselId, setVesselId] = useState<string>(vessels[0]?.id ?? "");
  const [probability, setProbability] = useState<number>(settings.defaultProbabilities["Secured"]);
  const [phases, setPhases] = useState<Phase[]>([
    {
      id: createId(),
      type: "Work",
      start: formatISO(new Date(), { representation: "complete" }),
      end: formatISO(addDays(new Date(), 14), { representation: "complete" })
    }
  ]);
  const [revenue, setRevenue] = useState(0);
  const [thirdPartyCost, setThirdPartyCost] = useState(0);

  const addPhase = (type: PhaseType) => {
    setPhases((prev) => [
      ...prev,
      {
        id: createId(),
        type,
        start: prev[prev.length - 1]?.end ?? formatISO(new Date(), { representation: "complete" }),
        end: formatISO(addDays(new Date(), 7), { representation: "complete" })
      }
    ]);
  };

  const updatePhase = (phaseId: string, patch: Partial<Phase>) => {
    setPhases((prev) => prev.map((phase) => (phase.id === phaseId ? { ...phase, ...patch } : phase)));
  };

  const removePhase = (phaseId: string) => {
    setPhases((prev) => prev.filter((phase) => phase.id !== phaseId));
  };

  const save = () => {
    if (!name.trim() || !vesselId) return;
    const item: ProspectItem = {
      id: createId(),
      name,
      line,
      primaryRegion: region,
      vesselId,
      probability,
      phases,
      financials: {
        revenue,
        thirdPartyCost
      }
    };
    upsertItem(item);
    onClose();
    setName("");
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-6">
      <div className="w-full max-w-2xl rounded border border-white/10 bg-slate-950 p-6 text-sm shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Add Prospect</h2>
          <button className="text-slate-400 hover:text-white" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-4">
          <label className="space-y-1">
            <span className="text-xs uppercase tracking-wide text-slate-400">Name</span>
            <input
              className="w-full rounded border border-white/10 bg-slate-900 px-3 py-2"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs uppercase tracking-wide text-slate-400">Vessel</span>
            <select
              className="w-full rounded border border-white/10 bg-slate-900 px-3 py-2"
              value={vesselId}
              onChange={(e) => setVesselId(e.target.value)}
            >
              {vessels.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-xs uppercase tracking-wide text-slate-400">Line</span>
            <select
              className="w-full rounded border border-white/10 bg-slate-900 px-3 py-2"
              value={line}
              onChange={(e) => {
                const next = e.target.value as Line;
                setLine(next);
                setProbability(settings.defaultProbabilities[next]);
              }}
            >
              {lines.map((line) => (
                <option key={line} value={line}>
                  {line}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-xs uppercase tracking-wide text-slate-400">Region</span>
            <select
              className="w-full rounded border border-white/10 bg-slate-900 px-3 py-2"
              value={region}
              onChange={(e) => setRegion(e.target.value as Region)}
            >
              {regions.map((region) => (
                <option key={region} value={region}>
                  {region}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-xs uppercase tracking-wide text-slate-400">Probability</span>
            <input
              type="number"
              className="w-full rounded border border-white/10 bg-slate-900 px-3 py-2"
              value={probability}
              onChange={(e) => setProbability(Number(e.target.value))}
              step="0.05"
              min={0}
              max={1}
            />
          </label>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4">
          <label className="space-y-1">
            <span className="text-xs uppercase tracking-wide text-slate-400">Revenue</span>
            <input
              type="number"
              className="w-full rounded border border-white/10 bg-slate-900 px-3 py-2"
              value={revenue}
              onChange={(e) => setRevenue(Number(e.target.value))}
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs uppercase tracking-wide text-slate-400">Third-party cost</span>
            <input
              type="number"
              className="w-full rounded border border-white/10 bg-slate-900 px-3 py-2"
              value={thirdPartyCost}
              onChange={(e) => setThirdPartyCost(Number(e.target.value))}
            />
          </label>
        </div>

        <section className="mt-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Phases</h3>
            <div className="space-x-2">
              {phaseTypes.map((type) => (
                <button
                  key={type}
                  className="rounded border border-white/20 px-3 py-1 text-xs hover:bg-white/10"
                  onClick={() => addPhase(type)}
                  type="button"
                >
                  + {type}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-2 space-y-2 text-xs">
            {phases.map((phase) => (
              <div key={phase.id} className="rounded border border-white/10 bg-slate-900/70 p-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{phase.type}</span>
                  <button className="text-slate-400 hover:text-red-400" onClick={() => removePhase(phase.id)}>
                    Remove
                  </button>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="block text-[10px] uppercase tracking-wide text-slate-400">Start</span>
                    <input
                      type="datetime-local"
                      className="w-full rounded border border-white/10 bg-slate-950 px-2 py-1"
                      value={phase.start.slice(0, 16)}
                      onChange={(e) => updatePhase(phase.id, { start: new Date(e.target.value).toISOString() })}
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="block text-[10px] uppercase tracking-wide text-slate-400">End</span>
                    <input
                      type="datetime-local"
                      className="w-full rounded border border-white/10 bg-slate-950 px-2 py-1"
                      value={phase.end.slice(0, 16)}
                      onChange={(e) => updatePhase(phase.id, { end: new Date(e.target.value).toISOString() })}
                    />
                  </label>
                  {phase.type === "Mobilization" && (
                    <>
                      <label className="space-y-1">
                        <span className="block text-[10px] uppercase tracking-wide text-slate-400">From</span>
                        <select
                          className="w-full rounded border border-white/10 bg-slate-950 px-2 py-1"
                          value={phase.fromRegion ?? region}
                          onChange={(e) => updatePhase(phase.id, { fromRegion: e.target.value as Region })}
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
                          value={phase.toRegion ?? region}
                          onChange={(e) => updatePhase(phase.id, { toRegion: e.target.value as Region })}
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
              </div>
            ))}
          </div>
        </section>

        <div className="mt-6 flex justify-end gap-3 text-xs">
          <button className="rounded border border-white/20 px-3 py-2 hover:bg-white/10" onClick={onClose}>
            Cancel
          </button>
          <button className="rounded bg-indigo-500 px-4 py-2 font-semibold text-white hover:bg-indigo-400" onClick={save}>
            Save Prospect
          </button>
        </div>
      </div>
    </div>
  );
}
