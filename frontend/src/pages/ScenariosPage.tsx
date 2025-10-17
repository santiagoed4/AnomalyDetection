import { useMemo, useState } from "react";
import { usePlannerStore } from "../state/store";
import { aggregateByYear, aggregatePortfolioTotals } from "../lib/metrics";
import type { Line } from "../types";

const lines: Line[] = ["Secured", "CommercialBase", "Alternative"];

export default function ScenariosPage() {
  const {
    scenarios,
    items,
    activeScenarioId,
    setActiveScenario,
    toggleItemIncluded,
    addScenario
  } = usePlannerStore();
  const [compareScenarioId, setCompareScenarioId] = useState<string | undefined>();

  const activeScenario = scenarios.find((scenario) => scenario.id === activeScenarioId);
  const compareScenario = scenarios.find((scenario) => scenario.id === compareScenarioId);

  const activeItems = useMemo(() => {
    const included = new Set(activeScenario?.includedItemIds ?? []);
    return items.filter((item) => included.has(item.id));
  }, [items, activeScenario]);

  const compareItems = useMemo(() => {
    if (!compareScenario) return [];
    const included = new Set(compareScenario.includedItemIds);
    return items.filter((item) => included.has(item.id));
  }, [items, compareScenario]);

  const summary = aggregatePortfolioTotals(aggregateByYear(activeItems));
  const compareSummary = compareItems.length
    ? aggregatePortfolioTotals(aggregateByYear(compareItems))
    : undefined;

  const quickInclude = (line: Line, include: boolean) => {
    if (!activeScenario) return;
    items
      .filter((item) => item.line === line)
      .forEach((item) => toggleItemIncluded(activeScenario.id, item.id, include));
  };

  const delta = compareSummary
    ? {
        work: summary.portfolio.workDays - compareSummary.portfolio.workDays,
        mob: summary.portfolio.mobilizationDays - compareSummary.portfolio.mobilizationDays,
        revenue: summary.portfolio.revenue - compareSummary.portfolio.revenue,
        profit: summary.portfolio.profit - compareSummary.portfolio.profit
      }
    : undefined;

  return (
    <div className="h-full overflow-auto p-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">Scenarios</h1>
        <div className="flex gap-2 text-sm">
          <button
            className="rounded border border-white/20 px-3 py-2 hover:bg-white/10"
            onClick={() => addScenario("Scenario Copy", activeScenarioId)}
          >
            Duplicate active
          </button>
          <button
            className="rounded border border-white/20 px-3 py-2 hover:bg-white/10"
            onClick={() => addScenario("Empty Scenario", null)}
          >
            New empty
          </button>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[320px,1fr]">
        <aside className="space-y-4">
          <div className="rounded border border-white/10 bg-slate-900/60">
            <div className="border-b border-white/10 px-4 py-2 text-sm font-semibold">Scenario list</div>
            <ul>
              {scenarios.map((scenario) => (
                <li key={scenario.id}>
                  <button
                    className={`flex w-full items-center justify-between px-4 py-2 text-left text-sm ${
                      scenario.id === activeScenarioId
                        ? "bg-white/10 text-white"
                        : "text-slate-300 hover:bg-white/5"
                    }`}
                    onClick={() => setActiveScenario(scenario.id)}
                  >
                    <span>{scenario.name}</span>
                    <span className="text-xs text-slate-400">
                      {scenario.includedItemIds.length} items
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded border border-white/10 bg-slate-900/60 p-4 text-xs">
            <div className="font-semibold uppercase tracking-wide text-slate-400">Quick actions</div>
            <div className="mt-3 space-y-2">
              <button
                className="w-full rounded border border-white/20 px-3 py-2 hover:bg-white/10"
                onClick={() => quickInclude("CommercialBase", true)}
              >
                Include all CB
              </button>
              <button
                className="w-full rounded border border-white/20 px-3 py-2 hover:bg-white/10"
                onClick={() => quickInclude("Alternative", false)}
              >
                Exclude all ALT
              </button>
            </div>
          </div>
        </aside>

        <section className="space-y-6">
          <div className="rounded border border-white/10 bg-slate-900/60 p-4">
            <h2 className="text-lg font-semibold">Included prospects</h2>
            <table className="mt-4 w-full text-sm">
              <thead className="bg-white/5 text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-3 py-2 text-left">Include</th>
                  <th className="px-3 py-2 text-left">Name</th>
                  <th className="px-3 py-2 text-left">Line</th>
                  <th className="px-3 py-2 text-left">Region</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-t border-white/5 text-xs">
                    <td className="px-3 py-2">
                      <input
                        type="checkbox"
                        checked={activeScenario?.includedItemIds.includes(item.id) ?? false}
                        onChange={(e) =>
                          toggleItemIncluded(activeScenarioId, item.id, e.target.checked)
                        }
                      />
                    </td>
                    <td className="px-3 py-2">{item.name}</td>
                    <td className="px-3 py-2">{item.line}</td>
                    <td className="px-3 py-2">{item.primaryRegion}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded border border-white/10 bg-slate-900/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-lg font-semibold">Comparison</h2>
              <select
                className="rounded border border-white/10 bg-slate-900 px-3 py-2 text-sm"
                value={compareScenarioId ?? ""}
                onChange={(e) => setCompareScenarioId(e.target.value || undefined)}
              >
                <option value="">Select scenario</option>
                {scenarios
                  .filter((scenario) => scenario.id !== activeScenarioId)
                  .map((scenario) => (
                    <option key={scenario.id} value={scenario.id}>
                      {scenario.name}
                    </option>
                  ))}
              </select>
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-2 text-sm">
              <ComparisonCard
                title="Work days"
                active={summary.portfolio.workDays}
                compare={compareSummary?.portfolio.workDays}
              />
              <ComparisonCard
                title="Mobilization days"
                active={summary.portfolio.mobilizationDays}
                compare={compareSummary?.portfolio.mobilizationDays}
              />
              <ComparisonCard
                title="Revenue"
                active={summary.portfolio.revenue}
                compare={compareSummary?.portfolio.revenue}
                currency
              />
              <ComparisonCard
                title="Profit"
                active={summary.portfolio.profit}
                compare={compareSummary?.portfolio.profit}
                currency
              />
            </div>
            {delta && (
              <div className="mt-4 rounded border border-white/10 bg-black/40 p-4 text-xs">
                <div className="font-semibold uppercase tracking-wide text-slate-400">Delta</div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Delta label="Work" value={delta.work} />
                  <Delta label="Mob" value={delta.mob} />
                  <Delta label="Revenue" value={delta.revenue} currency />
                  <Delta label="Profit" value={delta.profit} currency />
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function ComparisonCard({
  title,
  active,
  compare,
  currency
}: {
  title: string;
  active: number;
  compare?: number;
  currency?: boolean;
}) {
  const format = (value: number) => (currency ? `$${value.toLocaleString()}` : value.toFixed(1));
  return (
    <div className="rounded border border-white/10 bg-slate-950/60 p-4">
      <div className="text-xs uppercase tracking-wide text-slate-400">{title}</div>
      <div className="mt-2 text-lg font-semibold">{format(active)}</div>
      {typeof compare === "number" && (
        <div className="text-xs text-slate-400">Compare: {format(compare)}</div>
      )}
    </div>
  );
}

function Delta({ label, value, currency }: { label: string; value: number; currency?: boolean }) {
  const formatted = currency ? `$${value.toFixed(0)}` : value.toFixed(1);
  const positive = value >= 0;
  return (
    <div className="rounded border border-white/10 bg-slate-900/60 p-2">
      <div className="text-[10px] uppercase tracking-wide text-slate-400">{label}</div>
      <div className={positive ? "text-green-400" : "text-red-400"}>{formatted}</div>
    </div>
  );
}
