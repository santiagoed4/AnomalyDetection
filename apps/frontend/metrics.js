import { ensureProbability, getProbabilityForItem } from './data.js';

const MS_IN_DAY = 24 * 60 * 60 * 1000;

function parseISO(date) {
  const dt = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) {
    throw new Error(`Invalid ISO date: ${date}`);
  }
  return dt;
}

export function diffDays(start, end) {
  return Math.max(0, Math.round((parseISO(end) - parseISO(start)) / MS_IN_DAY));
}

export function splitPhaseByYear(phase) {
  const result = [];
  let cursor = parseISO(phase.start);
  const end = parseISO(phase.end);
  while (cursor < end) {
    const year = cursor.getUTCFullYear();
    const yearEnd = new Date(Date.UTC(year + 1, 0, 1));
    const segmentEnd = yearEnd < end ? yearEnd : end;
    result.push({
      ...phase,
      start: cursor.toISOString().slice(0, 10),
      end: segmentEnd.toISOString().slice(0, 10)
    });
    cursor = segmentEnd;
  }
  return result;
}

export function summarizeItem(item) {
  let workDays = 0;
  let mobilizationDays = 0;
  for (const phase of item.phases) {
    const days = diffDays(phase.start, phase.end);
    if (phase.type === 'Mobilization') mobilizationDays += days;
    else workDays += days;
  }
  const vesselDaysTotal = workDays + mobilizationDays;
  const revenue = item.financials?.revenue ?? 0;
  const thirdPartyCost = item.financials?.thirdPartyCost ?? 0;
  const profit = revenue - thirdPartyCost;
  const contributionMargin = revenue > 0 ? profit / revenue : 0;
  return {
    workDays,
    mobilizationDays,
    vesselDaysTotal,
    revenue,
    thirdPartyCost,
    profit,
    contributionMargin
  };
}

export function summarizeItems(items, options = {}) {
  const expected = options.expected ?? false;
  const perYear = new Map();
  const perVessel = new Map();
  const totals = {
    workDays: 0,
    mobilizationDays: 0,
    vesselDaysTotal: 0,
    revenue: 0,
    thirdPartyCost: 0,
    profit: 0
  };

  for (const item of items) {
    const weight = expected ? ensureProbability(item) : 1;
    const summary = summarizeItem(item);
    for (const key of Object.keys(totals)) {
      totals[key] += summary[key] * weight;
    }

    const vesselEntry = perVessel.get(item.vesselId) ?? {
      workDays: 0,
      mobilizationDays: 0,
      vesselDaysTotal: 0,
      revenue: 0,
      thirdPartyCost: 0,
      profit: 0
    };
    for (const key of Object.keys(totals)) {
      vesselEntry[key] += summary[key] * weight;
    }
    perVessel.set(item.vesselId, vesselEntry);

    for (const phase of item.phases) {
      for (const chunk of splitPhaseByYear(phase)) {
        const year = parseISO(chunk.start).getUTCFullYear();
        const key = `${item.vesselId}-${year}`;
        const entry = perYear.get(key) ?? {
          vesselId: item.vesselId,
          year,
          workDays: 0,
          mobilizationDays: 0,
          vesselDaysTotal: 0,
          revenue: 0,
          thirdPartyCost: 0,
          profit: 0,
          contributionMargin: 0
        };
        const days = diffDays(chunk.start, chunk.end) * weight;
        if (chunk.type === 'Mobilization') entry.mobilizationDays += days;
        else entry.workDays += days;
        entry.vesselDaysTotal = entry.workDays + entry.mobilizationDays;
        const ratio = days / Math.max(summary.workDays + summary.mobilizationDays, 1);
        entry.revenue += summary.revenue * ratio * weight;
        entry.thirdPartyCost += summary.thirdPartyCost * ratio * weight;
        entry.profit += summary.profit * ratio * weight;
        entry.contributionMargin = entry.revenue > 0 ? entry.profit / entry.revenue : 0;
        perYear.set(key, entry);
      }
    }
  }

  return {
    totals,
    perVessel,
    perYear
  };
}

export function formatCurrency(value) {
  return `$${value.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
}

export function formatNumber(value) {
  return value.toLocaleString('en-US', { maximumFractionDigits: 1 });
}

export function scenarioDelta(aItems, bItems, expected) {
  const a = summarizeItems(aItems, { expected });
  const b = summarizeItems(bItems, { expected });
  const diff = {};
  for (const key of Object.keys(a.totals)) {
    diff[key] = b.totals[key] - a.totals[key];
  }
  return { a, b, diff };
}

export function computeYearOptions(items) {
  const years = new Set();
  for (const item of items) {
    for (const phase of item.phases) {
      const start = parseISO(phase.start).getUTCFullYear();
      const end = parseISO(phase.end).getUTCFullYear();
      for (let year = start; year <= end; year += 1) {
        years.add(year);
      }
    }
  }
  return Array.from(years).sort((a, b) => a - b);
}

export function probabilityLabel(item) {
  const value = getProbabilityForItem(item);
  return `${Math.round(value * 100)}%`;
}
