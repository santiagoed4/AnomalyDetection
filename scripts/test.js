#!/usr/bin/env node
import assert from 'node:assert/strict';
import { summarizeItem, diffDays, splitPhaseByYear } from '../apps/frontend/metrics.js';

function runTests() {
  const sample = {
    phases: [
      { id: 'p1', type: 'Work', start: '2024-01-01', end: '2024-01-11' },
      { id: 'p2', type: 'Mobilization', start: '2024-01-11', end: '2024-01-16' }
    ],
    financials: { revenue: 1000, thirdPartyCost: 400 }
  };
  const summary = summarizeItem(sample);
  assert.equal(summary.workDays, 10);
  assert.equal(summary.mobilizationDays, 5);
  assert.equal(summary.vesselDaysTotal, 15);
  assert.equal(summary.profit, 600);

  assert.equal(diffDays('2024-02-01', '2024-03-01'), 29);

  const segments = splitPhaseByYear({
    id: 'p',
    type: 'Work',
    start: '2024-12-20',
    end: '2025-01-05'
  });
  assert.equal(segments.length, 2);
  assert.equal(segments[0].end, '2025-01-01');
  assert.equal(segments[1].start, '2025-01-01');
}

runTests();
console.log('All tests passed.');
