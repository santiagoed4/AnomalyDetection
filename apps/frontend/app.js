import {
  getState,
  subscribe,
  selectScenario,
  duplicateScenario,
  setView,
  getScenarioItems,
  setExpectedMode,
  getCurrentScenario,
  getScenarios,
  renameScenario,
  upsertProspect,
  deleteProspect,
  vessels,
  regions,
  regionColors,
  normalizeProspect,
  generateId,
  toggleProspectInScenario,
  getScenarioById,
  getAllItems,
  reorderProspect,
  ensureProbability
} from './data.js';
import { renderTimeline } from './timeline.js';
import {
  summarizeItem,
  summarizeItems,
  formatCurrency,
  formatNumber,
  computeYearOptions,
  scenarioDelta,
  probabilityLabel
} from './metrics.js';

const timelineContainer = document.getElementById('timeline-container');
const scenarioSelect = document.getElementById('scenario-select');
const duplicateButton = document.getElementById('duplicate-scenario');
const compareButton = document.getElementById('compare-scenarios');
const addProspectButton = document.getElementById('add-prospect');
const zoomRange = document.getElementById('zoom-range');
const viewStartInput = document.getElementById('view-start');
const legendEl = document.getElementById('legend');
const detailsPanel = document.getElementById('details-panel');
const expectedToggle = document.getElementById('expected-toggle');
const yearFilter = document.getElementById('year-filter');
const reportsContainer = document.getElementById('reports-container');
const prospectDialog = document.getElementById('prospect-dialog');
const prospectForm = document.getElementById('prospect-form');
const prospectFormTitle = document.getElementById('prospect-form-title');
const phasesList = document.getElementById('phases-list');
const addPhaseButton = document.getElementById('add-phase');
const deleteProspectButton = document.getElementById('delete-prospect');
const scenarioDialog = document.getElementById('scenario-dialog');
const scenarioForm = document.getElementById('scenario-form');
const comparisonDialog = document.getElementById('comparison-dialog');
const comparisonContent = document.getElementById('comparison-content');
const toggleThemeButton = document.getElementById('toggle-theme');

let selectedItemId = null;

function initLegend() {
  legendEl.innerHTML = '';
  for (const region of regions) {
    const span = document.createElement('span');
    span.textContent = region;
    span.style.setProperty('--color', regionColors[region]);
    span.style.color = regionColors[region];
    span.style.fontWeight = '600';
    span.style.filter = 'brightness(0.9)';
    span.style.setProperty('display', 'inline-flex');
    span.style.setProperty('alignItems', 'center');
    span.style.setProperty('gap', '0.35rem');
    span.style.position = 'relative';
    const dot = document.createElement('span');
    dot.style.width = '12px';
    dot.style.height = '12px';
    dot.style.borderRadius = '999px';
    dot.style.background = regionColors[region];
    span.prepend(dot);
    legendEl.appendChild(span);
  }
}

function updateScenarioOptions(state) {
  scenarioSelect.innerHTML = '';
  for (const scenario of state.scenarios) {
    const option = document.createElement('option');
    option.value = scenario.id;
    option.textContent = scenario.name;
    if (scenario.id === state.selectedScenarioId) {
      option.selected = true;
    }
    scenarioSelect.appendChild(option);
  }
}

function renderDetailsPanel(state) {
  const scenario = getCurrentScenario();
  const item = state.items.find((it) => it.id === selectedItemId);
  if (!item) {
    detailsPanel.classList.add('empty');
    detailsPanel.innerHTML = 'Select a prospect to view details.';
    return;
  }
  detailsPanel.classList.remove('empty');
  const summary = summarizeItem(item);
  const probability = probabilityLabel(item);
  const included = !!scenario.include[item.id];
  const phases = item.phases
    .map((phase) => {
      const parts = [
        `<dt>${phase.type}</dt>`,
        `<dd>${phase.label ?? ''}</dd>`,
        `<dd>${new Date(`${phase.start}T00:00:00Z`).toLocaleDateString()} → ${new Date(`${phase.end}T00:00:00Z`).toLocaleDateString()}</dd>`
      ];
      if (phase.fromRegion && phase.toRegion) {
        parts.push(`<dd>${phase.fromRegion} → ${phase.toRegion}</dd>`);
      }
      return parts.join('');
    })
    .join('');
  const includeCheckbox = `<label><input type="checkbox" data-scenario-include ${
    included ? 'checked' : ''
  } /> Include in scenario</label>`;

  detailsPanel.innerHTML = `
    <header>
      <h3>${item.name}</h3>
      <p>${item.primaryRegion} • ${item.line} • Probability ${probability}</p>
      ${included ? '' : '<p><em>Excluded from this scenario.</em></p>'}
    </header>
    ${includeCheckbox}
    <dl>${phases}</dl>
    <div class="metrics">
      <p><strong>Work days:</strong> ${formatNumber(summary.workDays)}</p>
      <p><strong>Mobilization days:</strong> ${formatNumber(summary.mobilizationDays)}</p>
      <p><strong>Vessel days:</strong> ${formatNumber(summary.vesselDaysTotal)}</p>
      <p><strong>Revenue:</strong> ${formatCurrency(summary.revenue)}</p>
      <p><strong>Profit:</strong> ${formatCurrency(summary.profit)}</p>
    </div>
    <button type="button" id="edit-selected">Edit Prospect</button>
  `;

  const includeToggle = detailsPanel.querySelector('[data-scenario-include]');
  includeToggle.addEventListener('change', (evt) => {
    toggleProspectInScenario(scenario.id, item.id, evt.target.checked);
  });

  const editButton = detailsPanel.querySelector('#edit-selected');
  editButton.addEventListener('click', () => {
    openProspectDialog(item);
  });
}

function renderReports(state) {
  const items = getScenarioItems();
  const expected = state.expectedMode;
  const year = yearFilter.value === 'all' ? null : Number(yearFilter.value);
  let filtered = items;
  if (year != null) {
    filtered = items.filter((item) =>
      item.phases.some((phase) => {
        const start = new Date(`${phase.start}T00:00:00Z`).getUTCFullYear();
        const end = new Date(`${phase.end}T00:00:00Z`).getUTCFullYear();
        return year >= start && year <= end;
      })
    );
  }
  const summary = summarizeItems(filtered, { expected });
  const rows = [];
  for (const [vesselId, values] of summary.perVessel.entries()) {
    const vessel = vessels.find((v) => v.id === vesselId);
    rows.push(`
      <tr>
        <td>${vessel?.name ?? vesselId}</td>
        <td>${formatNumber(values.workDays)}</td>
        <td>${formatNumber(values.mobilizationDays)}</td>
        <td>${formatNumber(values.vesselDaysTotal)}</td>
        <td>${formatCurrency(values.revenue)}</td>
        <td>${formatCurrency(values.thirdPartyCost)}</td>
        <td>${formatCurrency(values.profit)}</td>
      </tr>
    `);
  }
  const totals = summary.totals;
  reportsContainer.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Vessel</th>
          <th>Work days</th>
          <th>Mobilization days</th>
          <th>Vessel days</th>
          <th>Revenue</th>
          <th>Third-party cost</th>
          <th>Profit</th>
        </tr>
      </thead>
      <tbody>${rows.join('')}</tbody>
      <tfoot>
        <tr>
          <th>Total</th>
          <th>${formatNumber(totals.workDays)}</th>
          <th>${formatNumber(totals.mobilizationDays)}</th>
          <th>${formatNumber(totals.vesselDaysTotal)}</th>
          <th>${formatCurrency(totals.revenue)}</th>
          <th>${formatCurrency(totals.thirdPartyCost)}</th>
          <th>${formatCurrency(totals.profit)}</th>
        </tr>
      </tfoot>
    </table>
  `;
}

function renderYearFilter(items) {
  const years = computeYearOptions(items);
  yearFilter.innerHTML = '<option value="all">All years</option>';
  for (const year of years) {
    const option = document.createElement('option');
    option.value = String(year);
    option.textContent = String(year);
    yearFilter.appendChild(option);
  }
}

function renderTimelineView(state) {
  const scenarioItems = getScenarioItems();
  renderTimeline({
    container: timelineContainer,
    items: scenarioItems,
    vessels: state.vessels,
    selectedId: selectedItemId,
    viewStart: state.viewStart,
    zoom: state.zoom,
    onSelect: (id) => {
      selectedItemId = id;
      renderDetailsPanel(getState());
    },
    onMove: (id, updates) => {
      reorderProspect(id, updates);
      selectedItemId = id;
    }
  });
}

function populateVesselOptions(select) {
  select.innerHTML = '';
  for (const vessel of vessels) {
    const option = document.createElement('option');
    option.value = vessel.id;
    option.textContent = vessel.name;
    select.appendChild(option);
  }
}

function populateRegionOptions(select) {
  select.innerHTML = '';
  for (const region of regions) {
    const option = document.createElement('option');
    option.value = region;
    option.textContent = region;
    select.appendChild(option);
  }
}

function createPhaseRow(phase) {
  const row = document.createElement('div');
  row.className = 'phase-row';
  row.dataset.phaseId = phase.id;
  row.innerHTML = `
    <label>Type
      <select name="type">
        <option value="Work" ${phase.type === 'Work' ? 'selected' : ''}>Work</option>
        <option value="Mobilization" ${phase.type === 'Mobilization' ? 'selected' : ''}>Mobilization</option>
      </select>
    </label>
    <label>Label
      <input name="label" value="${phase.label ?? ''}" />
    </label>
    <label>Start
      <input name="start" type="date" value="${phase.start}" required />
    </label>
    <label>End
      <input name="end" type="date" value="${phase.end}" required />
    </label>
    <label>From
      <select name="fromRegion">
        <option value="">-</option>
        ${regions
          .map((region) => `<option value="${region}" ${phase.fromRegion === region ? 'selected' : ''}>${region}</option>`)
          .join('')}
      </select>
    </label>
    <label>To
      <select name="toRegion">
        <option value="">-</option>
        ${regions
          .map((region) => `<option value="${region}" ${phase.toRegion === region ? 'selected' : ''}>${region}</option>`)
          .join('')}
      </select>
    </label>
    <button type="button" class="danger" data-remove-phase>Remove</button>
  `;
  row.querySelector('[data-remove-phase]').addEventListener('click', () => {
    row.remove();
  });
  return row;
}

function openProspectDialog(item) {
  populateVesselOptions(prospectForm.elements.vessel);
  populateRegionOptions(prospectForm.elements.region);
  let prospect = item;
  if (!prospect) {
    prospect = {
      id: null,
      name: '',
      vesselId: vessels[0].id,
      line: 'Secured',
      primaryRegion: regions[0],
      probability: undefined,
      phases: [
        {
          id: generateId('phase'),
          type: 'Work',
          label: 'New scope',
          start: new Date().toISOString().slice(0, 10),
          end: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
        }
      ],
      financials: {
        revenue: 0,
        thirdPartyCost: 0,
        vesselDaysRate: undefined
      },
      notes: ''
    };
  }

  prospectForm.elements.id.value = prospect.id ?? '';
  prospectForm.elements.name.value = prospect.name;
  prospectForm.elements.vessel.value = prospect.vesselId;
  prospectForm.elements.line.value = prospect.line;
  prospectForm.elements.region.value = prospect.primaryRegion;
  prospectForm.elements.probability.value = prospect.probability ?? ensureProbability(prospect);
  prospectForm.elements.revenue.value = prospect.financials?.revenue ?? '';
  prospectForm.elements.thirdPartyCost.value = prospect.financials?.thirdPartyCost ?? '';
  prospectForm.elements.vesselDaysRate.value = prospect.financials?.vesselDaysRate ?? '';
  prospectForm.elements.notes.value = prospect.notes ?? '';

  phasesList.innerHTML = '';
  for (const phase of prospect.phases) {
    phasesList.appendChild(createPhaseRow(phase));
  }

  deleteProspectButton.style.display = prospect.id ? 'inline-flex' : 'none';
  prospectFormTitle.textContent = prospect.id ? 'Edit Prospect' : 'Add Prospect';
  prospectDialog.showModal();
}

function collectPhases() {
  const rows = Array.from(phasesList.querySelectorAll('.phase-row'));
  return rows.map((row) => {
    const type = row.querySelector('select[name="type"]').value;
    const label = row.querySelector('input[name="label"]').value;
    const start = row.querySelector('input[name="start"]').value;
    const end = row.querySelector('input[name="end"]').value;
    const fromRegion = row.querySelector('select[name="fromRegion"]').value || undefined;
    const toRegion = row.querySelector('select[name="toRegion"]').value || undefined;
    if (!start || !end) {
      throw new Error('All phases require start and end dates.');
    }
    if (new Date(`${end}T00:00:00Z`) <= new Date(`${start}T00:00:00Z`)) {
      throw new Error('Phase end must be after start.');
    }
    return {
      id: row.dataset.phaseId ?? generateId('phase'),
      type,
      label,
      start,
      end,
      fromRegion,
      toRegion
    };
  });
}

function handleProspectSubmit(evt) {
  evt.preventDefault();
  try {
    const phases = collectPhases();
    if (phases.length === 0) {
      alert('Please add at least one phase.');
      return;
    }
    const data = {
      id: prospectForm.elements.id.value || undefined,
      name: prospectForm.elements.name.value,
      vesselId: prospectForm.elements.vessel.value,
      line: prospectForm.elements.line.value,
      primaryRegion: prospectForm.elements.region.value,
      probability: parseFloat(prospectForm.elements.probability.value),
      phases,
      financials: {
        revenue: Number(prospectForm.elements.revenue.value || 0),
        thirdPartyCost: Number(prospectForm.elements.thirdPartyCost.value || 0),
        vesselDaysRate: prospectForm.elements.vesselDaysRate.value
          ? Number(prospectForm.elements.vesselDaysRate.value)
          : undefined
      },
      notes: prospectForm.elements.notes.value
    };
    const normalized = normalizeProspect(data);
    upsertProspect(normalized);
    selectedItemId = normalized.id;
    prospectDialog.close();
  } catch (err) {
    alert(err.message);
  }
}

function handleDeleteProspect() {
  const id = prospectForm.elements.id.value;
  if (!id) {
    prospectDialog.close();
    return;
  }
  if (confirm('Delete this prospect?')) {
    deleteProspect(id);
    selectedItemId = null;
    prospectDialog.close();
  }
}

function openScenarioDialog() {
  const scenarios = getScenarios();
  const selects = scenarioForm.querySelectorAll('select');
  for (const select of selects) {
    select.innerHTML = '';
    for (const scenario of scenarios) {
      const option = document.createElement('option');
      option.value = scenario.id;
      option.textContent = scenario.name;
      select.appendChild(option);
    }
  }
  scenarioDialog.showModal();
}

function renderComparison(result) {
  const { a, b, diff } = result;
  const metrics = [
    ['Work days', 'workDays'],
    ['Mobilization days', 'mobilizationDays'],
    ['Vessel days', 'vesselDaysTotal'],
    ['Revenue', 'revenue', formatCurrency],
    ['Third-party cost', 'thirdPartyCost', formatCurrency],
    ['Profit', 'profit', formatCurrency]
  ];
  const rows = metrics
    .map(([label, key, formatter]) => {
      const format = formatter ?? ((value) => formatNumber(value));
      return `<tr><th>${label}</th><td>${format(a.totals[key])}</td><td>${format(b.totals[key])}</td><td>${format(diff[key])}</td></tr>`;
    })
    .join('');
  comparisonContent.innerHTML = `
    <h3>Scenario Comparison</h3>
    <table>
      <thead>
        <tr><th>Metric</th><th>A</th><th>B</th><th>Delta</th></tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
  comparisonDialog.showModal();
}

function setupEventListeners() {
  scenarioSelect.addEventListener('change', (evt) => {
    selectScenario(evt.target.value);
  });

  duplicateButton.addEventListener('click', () => {
    const newScenario = duplicateScenario();
    const name = prompt('Scenario name', newScenario.name);
    if (name) renameScenario(newScenario.id, name);
  });

  compareButton.addEventListener('click', openScenarioDialog);

  addProspectButton.addEventListener('click', () => openProspectDialog());

  zoomRange.addEventListener('input', (evt) => {
    setView({ zoom: Number(evt.target.value) });
  });

  viewStartInput.addEventListener('change', (evt) => {
    if (evt.target.value) {
      setView({ viewStart: evt.target.value });
    }
  });

  expectedToggle.addEventListener('change', (evt) => {
    setExpectedMode(evt.target.checked);
  });

  addPhaseButton.addEventListener('click', () => {
    phasesList.appendChild(
      createPhaseRow({
        id: generateId('phase'),
        type: 'Work',
        label: 'New phase',
        start: new Date().toISOString().slice(0, 10),
        end: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
      })
    );
  });

  prospectForm.addEventListener('submit', handleProspectSubmit);
  deleteProspectButton.addEventListener('click', handleDeleteProspect);

  prospectForm.addEventListener('reset', () => prospectDialog.close());
  prospectDialog.addEventListener('cancel', () => prospectDialog.close());

  scenarioForm.addEventListener('submit', (evt) => {
    evt.preventDefault();
    const scenarioA = getScenarioById(scenarioForm.elements.scenarioA.value);
    const scenarioB = getScenarioById(scenarioForm.elements.scenarioB.value);
    if (!scenarioA || !scenarioB) {
      alert('Select two scenarios to compare.');
      return;
    }
    const aItems = getAllItems().filter((item) => scenarioA.include[item.id]);
    const bItems = getAllItems().filter((item) => scenarioB.include[item.id]);
    const result = scenarioDelta(aItems, bItems, expectedToggle.checked);
    scenarioDialog.close();
    renderComparison(result);
  });

  comparisonDialog.addEventListener('cancel', () => comparisonDialog.close());
  comparisonDialog.addEventListener('close', () => comparisonDialog.close());

  toggleThemeButton.addEventListener('click', () => {
    document.body.classList.toggle('dark');
  });
}

function initialize() {
  initLegend();
  setupEventListeners();
  const state = getState();
  viewStartInput.value = state.viewStart;
  zoomRange.value = state.zoom;
  expectedToggle.checked = state.expectedMode;
  renderYearFilter(getScenarioItems());
}

subscribe((state) => {
  updateScenarioOptions(state);
  renderTimelineView(state);
  renderDetailsPanel(state);
  renderReports(state);
  renderYearFilter(getScenarioItems());
  viewStartInput.value = state.viewStart;
  zoomRange.value = state.zoom;
  expectedToggle.checked = state.expectedMode;
});

initialize();
