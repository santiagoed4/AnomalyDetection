import { addYears, differenceInCalendarDays, isBefore, min as minDate, parseISO } from "date-fns";
import type { Phase, ProspectItem } from "../types";

export interface MetricsOptions {
  expectedValues?: boolean;
}

export interface ItemBreakdown {
  workDays: number;
  mobilizationDays: number;
  vesselDaysTotal: number;
  revenue: number;
  thirdPartyCost: number;
  profit: number;
  contributionMargin: number;
}

export function days(start: string | Date, end: string | Date): number {
  const s = typeof start === "string" ? parseISO(start) : start;
  const e = typeof end === "string" ? parseISO(end) : end;
  return differenceInCalendarDays(e, s);
}

export function calculateItemBreakdown(
  item: ProspectItem,
  options: MetricsOptions = {}
): ItemBreakdown {
  const probability = options.expectedValues && item.line !== "Secured" ? item.probability ?? 1 : 1;
  const workDays = sumPhaseDays(item.phases, "Work") * probability;
  const mobilizationDays = sumPhaseDays(item.phases, "Mobilization") * probability;
  const revenue = (item.financials?.revenue ?? 0) * probability;
  const thirdPartyCost = (item.financials?.thirdPartyCost ?? 0) * probability;
  const profit = revenue - thirdPartyCost;
  const contributionMargin = revenue > 0 ? profit / revenue : 0;

  return {
    workDays,
    mobilizationDays,
    vesselDaysTotal: workDays + mobilizationDays,
    revenue,
    thirdPartyCost,
    profit,
    contributionMargin
  };
}

export function sumPhaseDays(phases: Phase[], type: Phase["type"]): number {
  return phases
    .filter((phase) => phase.type === type)
    .reduce((total, phase) => total + days(phase.start, phase.end), 0);
}

export function splitPhaseAcrossYears(phase: Phase) {
  const segments: Array<Phase & { year: number; duration: number }> = [];
  const start = parseISO(phase.start);
  const end = parseISO(phase.end);
  let cursor = start;

  while (isBefore(cursor, end)) {
    const year = cursor.getUTCFullYear();
    const yearEnd = minDate([end, addYears(new Date(Date.UTC(year, 0, 1)), 1)]);
    const duration = days(cursor, yearEnd);
    if (duration <= 0) break;
    segments.push({ ...phase, start: cursor.toISOString(), end: yearEnd.toISOString(), year, duration });
    cursor = yearEnd;
  }

  return segments;
}

export type AggregateByYearResult = Record<number, Record<string, ItemBreakdown>>;

export function aggregateByYear(
  items: ProspectItem[],
  options: MetricsOptions = {}
): AggregateByYearResult {
  const byYear: AggregateByYearResult = {};
  for (const item of items) {
    const probability = options.expectedValues && item.line !== "Secured" ? item.probability ?? 1 : 1;

    for (const phase of item.phases) {
      const segments = splitPhaseAcrossYears(phase);
      for (const segment of segments) {
        const vesselMap = (byYear[segment.year] = byYear[segment.year] ?? {});
        const vesselMetrics = (vesselMap[item.vesselId] = vesselMap[item.vesselId] ?? emptyMetrics());
        if (phase.type === "Work") {
          vesselMetrics.workDays += segment.duration * probability;
        } else {
          vesselMetrics.mobilizationDays += segment.duration * probability;
        }
      }
    }

    const metrics = calculateItemBreakdown(item, options);
    const yearsCovered = new Set<number>();
    item.phases
      .flatMap((phase) => splitPhaseAcrossYears(phase))
      .forEach((segment) => yearsCovered.add(segment.year));
    const yearCount = yearsCovered.size || 1;

    for (const year of yearsCovered) {
      const vesselMetrics = byYear[year][item.vesselId];
      vesselMetrics.revenue += metrics.revenue / yearCount;
      vesselMetrics.thirdPartyCost += metrics.thirdPartyCost / yearCount;
      vesselMetrics.profit += metrics.profit / yearCount;
    }
  }

  for (const vesselMap of Object.values(byYear)) {
    for (const metrics of Object.values(vesselMap)) {
      metrics.vesselDaysTotal = metrics.workDays + metrics.mobilizationDays;
      metrics.contributionMargin = metrics.revenue > 0 ? metrics.profit / metrics.revenue : 0;
    }
  }

  return byYear;
}

export function aggregatePortfolioTotals(byYear: AggregateByYearResult) {
  const totals: Record<number, ItemBreakdown> = {};
  const byVessel: Record<string, ItemBreakdown> = {};
  const portfolio = emptyMetrics();

  for (const [yearKey, vesselEntries] of Object.entries(byYear)) {
    const year = Number(yearKey);
    const yearTotals = (totals[year] = emptyMetrics());
    for (const [vesselId, metrics] of Object.entries(vesselEntries)) {
      yearTotals.workDays += metrics.workDays;
      yearTotals.mobilizationDays += metrics.mobilizationDays;
      yearTotals.vesselDaysTotal += metrics.vesselDaysTotal;
      yearTotals.revenue += metrics.revenue;
      yearTotals.thirdPartyCost += metrics.thirdPartyCost;
      yearTotals.profit += metrics.profit;

      const vesselAgg = (byVessel[vesselId] = byVessel[vesselId] ?? emptyMetrics());
      vesselAgg.workDays += metrics.workDays;
      vesselAgg.mobilizationDays += metrics.mobilizationDays;
      vesselAgg.vesselDaysTotal += metrics.vesselDaysTotal;
      vesselAgg.revenue += metrics.revenue;
      vesselAgg.thirdPartyCost += metrics.thirdPartyCost;
      vesselAgg.profit += metrics.profit;
    }
    yearTotals.contributionMargin = yearTotals.revenue > 0 ? yearTotals.profit / yearTotals.revenue : 0;
  }

  for (const metrics of Object.values(byVessel)) {
    metrics.contributionMargin = metrics.revenue > 0 ? metrics.profit / metrics.revenue : 0;
    portfolio.workDays += metrics.workDays;
    portfolio.mobilizationDays += metrics.mobilizationDays;
    portfolio.vesselDaysTotal += metrics.vesselDaysTotal;
    portfolio.revenue += metrics.revenue;
    portfolio.thirdPartyCost += metrics.thirdPartyCost;
    portfolio.profit += metrics.profit;
  }
  portfolio.contributionMargin = portfolio.revenue > 0 ? portfolio.profit / portfolio.revenue : 0;

  return { totals, byVessel, portfolio };
}

function emptyMetrics(): ItemBreakdown {
  return {
    workDays: 0,
    mobilizationDays: 0,
    vesselDaysTotal: 0,
    revenue: 0,
    thirdPartyCost: 0,
    profit: 0,
    contributionMargin: 0
  };
}
