import type { Line, Region } from "../types";
import { laneBadge, laneLabels, regionColors } from "../state/store";
import clsx from "clsx";

interface LegendFiltersProps {
  regions: Region[];
  selectedRegions: Region[];
  onRegionsChange: (regions: Region[]) => void;
  selectedLines: Line[];
  onLinesChange: (lines: Line[]) => void;
}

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

export default function LegendFilters({
  regions,
  selectedRegions,
  onRegionsChange,
  selectedLines,
  onLinesChange
}: LegendFiltersProps) {
  const toggleRegion = (region: Region) => {
    const set = new Set(selectedRegions);
    if (set.has(region)) {
      set.delete(region);
    } else {
      set.add(region);
    }
    const next = set.size ? (Array.from(set) as Region[]) : regions;
    onRegionsChange(next);
  };

  const toggleLine = (line: Line) => {
    const set = new Set(selectedLines);
    if (set.has(line)) {
      set.delete(line);
    } else {
      set.add(line);
    }
    const next = set.size ? (Array.from(set) as Line[]) : allLines;
    onLinesChange(next);
  };

  return (
    <div className="flex flex-wrap gap-4 text-xs">
      <div>
        <h4 className="font-semibold mb-2 uppercase tracking-wide text-slate-400">Regions</h4>
        <div className="flex flex-wrap gap-2">
          {allRegions.map((region) => (
            <button
              key={region}
              className={clsx(
                "flex items-center gap-2 rounded px-2 py-1 border",
                selectedRegions.includes(region)
                  ? "border-white/60 bg-white/10"
                  : "border-white/10 bg-white/5 text-slate-400"
              )}
              onClick={() => toggleRegion(region)}
              type="button"
            >
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: regionColors[region] }}
              />
              {region}
            </button>
          ))}
        </div>
      </div>
      <div>
        <h4 className="font-semibold mb-2 uppercase tracking-wide text-slate-400">Lines</h4>
        <div className="flex gap-2">
          {allLines.map((line) => (
            <button
              key={line}
              className={clsx(
                "flex items-center gap-2 rounded px-3 py-1 border",
                selectedLines.includes(line)
                  ? "border-white/60 bg-white/10"
                  : "border-white/10 bg-white/5 text-slate-400"
              )}
              onClick={() => toggleLine(line)}
              type="button"
            >
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-[10px] font-bold">
                {laneBadge[line]}
              </span>
              {laneLabels[line]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
