import { useMemo, useState } from "react";
import LegendFilters from "../components/LegendFilters";
import ScenarioToolbar from "../components/ScenarioToolbar";
import { aggregateByYear, aggregatePortfolioTotals, calculateItemBreakdown } from "../lib/metrics";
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

export default function DashboardPage() {
  const { items, vessels, scenarios, activeScenarioId } = usePlannerStore();
  const [expected, setExpected] = useState(false);
  const [selectedRegions, setSelectedRegions] = useState<Region[]>(allRegions);
  const [selectedLines, setSelectedLines] = useState<Line[]>(allLines);
  const [exporting, setExporting] = useState(false);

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

  const byYear = useMemo(() => aggregateByYear(filteredItems, { expectedValues: expected }), [filteredItems, expected]);
  const aggregates = useMemo(() => aggregatePortfolioTotals(byYear), [byYear]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const response = await fetch("/api/export/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expected, regions: selectedRegions, lines: selectedLines })
      });
      if (!response.ok) throw new Error("Failed to export");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "portfolio-summary.csv";
      anchor.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error(error);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <header className="border-b border-white/5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <ScenarioToolbar onExpectedChange={setExpected} expected={expected} />
          <button
            className="rounded bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-400 disabled:opacity-40"
            onClick={handleExport}
            disabled={exporting}
          >
            {exporting ? "Exporting..." : "Export CSV"}
          </button>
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
      <section className="flex-1 overflow-auto p-6">
        <div className="grid gap-4 md:grid-cols-3">
          <SummaryCard title="Portfolio Work Days" value={aggregates.portfolio.workDays.toFixed(1)} />
          <SummaryCard title="Portfolio Revenue" value={`$${aggregates.portfolio.revenue.toLocaleString()}`} />
          <SummaryCard
            title="Contribution Margin"
            value={`${(aggregates.portfolio.contributionMargin * 100).toFixed(1)}%`}
          />
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <YearlyTable byYear={byYear} />
          <VesselTable vessels={vessels.map((v) => ({ id: v.id, name: v.name }))} metrics={aggregates.byVessel} />
        </div>
      </section>
    </div>
  );
}

function SummaryCard({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded border border-white/10 bg-slate-900/60 p-4">
      <div className="text-xs uppercase tracking-wide text-slate-400">{title}</div>
      <div className="mt-2 text-2xl font-semibold text-white">{value}</div>
    </div>
  );
}

function YearlyTable({ byYear }: { byYear: ReturnType<typeof aggregateByYear> }) {
  const years = Object.keys(byYear).sort();
  return (
    <div className="overflow-hidden rounded border border-white/10 bg-slate-900/60">
      <div className="border-b border-white/10 px-4 py-2 text-sm font-semibold">Yearly Summary</div>
      <table className="w-full text-sm">
        <thead className="bg-white/5 text-xs uppercase tracking-wide text-slate-400">
          <tr>
            <th className="px-4 py-2 text-left">Year</th>
            <th className="px-4 py-2 text-right">Work Days</th>
            <th className="px-4 py-2 text-right">Mob Days</th>
            <th className="px-4 py-2 text-right">Revenue</th>
            <th className="px-4 py-2 text-right">Profit</th>
          </tr>
        </thead>
        <tbody>
          {years.map((year) => {
            const totals = Object.values(byYear[Number(year)] ?? {}).reduce(
              (acc, value) => {
                acc.work += value.workDays;
                acc.mob += value.mobilizationDays;
                acc.revenue += value.revenue;
                acc.profit += value.profit;
                return acc;
              },
              { work: 0, mob: 0, revenue: 0, profit: 0 }
            );
            return (
              <tr key={year} className="border-t border-white/5 text-xs">
                <td className="px-4 py-2">{year}</td>
                <td className="px-4 py-2 text-right">{totals.work.toFixed(1)}</td>
                <td className="px-4 py-2 text-right">{totals.mob.toFixed(1)}</td>
                <td className="px-4 py-2 text-right">${totals.revenue.toFixed(0)}</td>
                <td className="px-4 py-2 text-right">${totals.profit.toFixed(0)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function VesselTable({
  vessels,
  metrics
}: {
  vessels: { id: string; name: string }[];
  metrics: Record<string, ReturnType<typeof calculateItemBreakdown>>;
}) {
  return (
    <div className="overflow-hidden rounded border border-white/10 bg-slate-900/60">
      <div className="border-b border-white/10 px-4 py-2 text-sm font-semibold">By Vessel</div>
      <table className="w-full text-sm">
        <thead className="bg-white/5 text-xs uppercase tracking-wide text-slate-400">
          <tr>
            <th className="px-4 py-2 text-left">Vessel</th>
            <th className="px-4 py-2 text-right">Work Days</th>
            <th className="px-4 py-2 text-right">Mob Days</th>
            <th className="px-4 py-2 text-right">Revenue</th>
            <th className="px-4 py-2 text-right">Profit</th>
          </tr>
        </thead>
        <tbody>
          {vessels.map((vessel) => {
            const data = metrics[vessel.id];
            if (!data) return null;
            return (
              <tr key={vessel.id} className="border-t border-white/5 text-xs">
                <td className="px-4 py-2">{vessel.name}</td>
                <td className="px-4 py-2 text-right">{data.workDays.toFixed(1)}</td>
                <td className="px-4 py-2 text-right">{data.mobilizationDays.toFixed(1)}</td>
                <td className="px-4 py-2 text-right">${data.revenue.toFixed(0)}</td>
                <td className="px-4 py-2 text-right">${data.profit.toFixed(0)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
