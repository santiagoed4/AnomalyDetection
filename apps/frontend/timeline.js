import { diffDays } from './metrics.js';
import { lineBadges, lineLabels, regionColors } from './data.js';

function parseISO(date) {
  return new Date(`${date}T00:00:00Z`);
}

function formatDate(date) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

function createTooltip() {
  const el = document.createElement('div');
  el.className = 'tooltip';
  el.style.display = 'none';
  document.body.appendChild(el);
  return el;
}

const tooltip = createTooltip();

function showTooltip(evt, content) {
  tooltip.innerHTML = content;
  tooltip.style.display = 'block';
  tooltip.style.left = `${evt.clientX + 12}px`;
  tooltip.style.top = `${evt.clientY + 12}px`;
}

function hideTooltip() {
  tooltip.style.display = 'none';
}

function createPhaseSegment(phase, totalDays, pxPerDay) {
  const segment = document.createElement('div');
  segment.style.flexBasis = `${(diffDays(phase.start, phase.end) / Math.max(totalDays, 1)) * 100}%`;
  segment.style.flexGrow = String(diffDays(phase.start, phase.end));
  segment.style.height = '100%';
  segment.style.position = 'relative';
  if (phase.type === 'Mobilization') {
    segment.style.backgroundImage = 'linear-gradient(45deg, rgba(255,255,255,0.4) 25%, transparent 25%, transparent 50%, rgba(255,255,255,0.4) 50%, rgba(255,255,255,0.4) 75%, transparent 75%, transparent)';
    segment.style.backgroundSize = '12px 12px';
  } else {
    segment.style.opacity = 0.9;
  }
  return segment;
}

export function renderTimeline({
  container,
  items,
  vessels,
  selectedId,
  viewStart,
  zoom,
  onSelect,
  onMove
}) {
  container.innerHTML = '';
  const grid = document.createElement('div');
  grid.className = 'timeline-grid';
  container.appendChild(grid);

  const startDate = parseISO(viewStart);
  const pxPerDay = 6 * zoom;

  const dropData = { itemId: null };

  function setupLaneDrop(laneEl, vesselId, line) {
    laneEl.addEventListener('dragover', (evt) => {
      evt.preventDefault();
    });
    laneEl.addEventListener('drop', (evt) => {
      evt.preventDefault();
      if (!dropData.itemId) return;
      onMove(dropData.itemId, { vesselId, line });
      dropData.itemId = null;
    });
  }

  const laneMap = new Map();

  for (const vessel of vessels) {
    const column = document.createElement('div');
    column.className = 'vessel-column';

    const header = document.createElement('div');
    header.className = 'vessel-header';
    header.innerHTML = `<strong>${vessel.name}</strong>`;
    column.appendChild(header);

    for (const line of ['Secured', 'CommercialBase', 'Alternative']) {
      const lane = document.createElement('div');
      lane.className = 'swimlane';
      lane.dataset.vesselId = vessel.id;
      lane.dataset.line = line;
      const badge = document.createElement('div');
      badge.className = 'swimlane-label';
      badge.textContent = lineLabels[line];
      lane.appendChild(badge);
      setupLaneDrop(lane, vessel.id, line);
      column.appendChild(lane);
      laneMap.set(`${vessel.id}-${line}`, lane);
    }

    grid.appendChild(column);
  }

  for (const item of items) {
    const totalDays = item.phases.reduce((sum, phase) => sum + diffDays(phase.start, phase.end), 0);
    if (totalDays === 0) continue;
    const lane = laneMap.get(`${item.vesselId}-${item.line}`);
    if (!lane) continue;

    const firstStart = item.phases[0].start;
    const left = diffDays(viewStart, firstStart) * pxPerDay;
    const width = totalDays * pxPerDay;

    const bar = document.createElement('div');
    bar.className = 'bar';
    if (item.line === 'Alternative') {
      bar.style.border = '2px dashed rgba(15,23,42,0.8)';
    }
    bar.style.background = regionColors[item.primaryRegion] ?? '#94a3b8';
    bar.style.left = `${left}px`;
    bar.style.width = `${Math.max(width, 32)}px`;
    bar.draggable = true;
    bar.dataset.itemId = item.id;

    if (item.id === selectedId) {
      bar.classList.add('selected');
    }

    const inner = document.createElement('div');
    inner.style.display = 'flex';
    inner.style.gap = '2px';
    inner.style.width = '100%';
    bar.appendChild(inner);

    for (const phase of item.phases) {
      inner.appendChild(createPhaseSegment(phase, totalDays, pxPerDay));
    }

    const label = document.createElement('div');
    label.className = 'label';
    label.textContent = item.name;
    const stats = document.createElement('div');
    stats.className = 'stats';
    stats.textContent = `${totalDays} days`;
    bar.appendChild(label);
    bar.appendChild(stats);

    bar.addEventListener('click', () => {
      onSelect(item.id);
    });

    bar.addEventListener('dragstart', (evt) => {
      dropData.itemId = item.id;
      evt.dataTransfer.setData('text/plain', item.id);
      evt.dataTransfer.effectAllowed = 'move';
    });

    bar.addEventListener('dragend', () => {
      dropData.itemId = null;
    });

    bar.addEventListener('pointerenter', (evt) => {
      const phases = item.phases
        .map((phase) => {
          const parts = [`<strong>${phase.type}</strong> ${formatDate(phase.start)} → ${formatDate(phase.end)}`];
          if (phase.fromRegion && phase.toRegion) {
            parts.push(`${phase.fromRegion} → ${phase.toRegion}`);
          }
          return parts.join('<br />');
        })
        .join('<hr />');
      showTooltip(evt, `<div><strong>${item.name}</strong></div><div>${phases}</div>`);
    });

    bar.addEventListener('pointermove', (evt) => {
      if (tooltip.style.display !== 'none') {
        tooltip.style.left = `${evt.clientX + 12}px`;
        tooltip.style.top = `${evt.clientY + 12}px`;
      }
    });

    bar.addEventListener('pointerleave', hideTooltip);

    lane.appendChild(bar);
  }
}
