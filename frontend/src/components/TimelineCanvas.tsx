import { useMemo, CSSProperties } from "react";
import { addMonths, differenceInCalendarMonths, format, parseISO } from "date-fns";
import type { Line, ProspectItem, Region, Vessel } from "../types";
import { laneBadge, laneLabels, regionColors } from "../state/store";
import clsx from "clsx";
import { TransformComponent, TransformWrapper } from "react-zoom-pan-pinch";
import { DndContext, DragEndEvent, useDraggable, useDroppable } from "@dnd-kit/core";
import { calculateItemBreakdown } from "../lib/metrics";

interface TimelineCanvasProps {
  vessels: Vessel[];
  items: ProspectItem[];
  selectedItemId?: string;
  onSelectItem: (id: string) => void;
  onMoveItem: (itemId: string, vesselId: string, line: Line) => void;
  filteredRegions: Region[];
  filteredLines: Line[];
}

interface BarProps {
  item: ProspectItem;
  laneId: string;
  minDate: Date;
  selected: boolean;
  onSelect: () => void;
  order: number;
}

const lines: Line[] = ["Secured", "CommercialBase", "Alternative"];
const dayMs = 1000 * 60 * 60 * 24;
const pxPerDay = 30;
const barHeight = 28;
const barGap = 14;
const lanePaddingY = 20;

function useLaneDroppable(id: string) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return { setNodeRef, isOver };
}

function DraggableBar({ item, laneId, minDate, selected, onSelect, order }: BarProps) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({ id: item.id, data: { laneId } });
  const start = parseISO(item.phases[0].start);
  const end = parseISO(item.phases[item.phases.length - 1].end);
  const left = ((start.getTime() - minDate.getTime()) / dayMs) * pxPerDay;
  const width = Math.max(4, ((end.getTime() - start.getTime()) / dayMs) * pxPerDay);
  const metrics = useMemo(() => calculateItemBreakdown(item), [item]);
  const style: CSSProperties = {
    left,
    top: lanePaddingY + order * (barHeight + barGap),
    transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined
  };

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      style={style}
      className={clsx("absolute cursor-grab active:cursor-grabbing", selected && "z-10")}
      onClick={onSelect}
    >
      <div
        className={clsx(
          "rounded border p-1 text-xs shadow-lg transition",
          item.line === "Alternative" ? "border-dashed border-white/40" : "border-white/40",
          selected ? "ring-2 ring-white" : "hover:ring-1 hover:ring-white/40"
        )}
        style={{
          width,
          backgroundColor: regionColors[item.primaryRegion],
          position: "relative",
          height: barHeight
        }}
      >
        <div className="absolute -left-3 top-1/2 -translate-y-1/2 text-[10px] font-bold">
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-950/80">
            {laneBadge[item.line]}
          </span>
        </div>
        <div className="flex h-full gap-1 overflow-hidden">
          {item.phases.map((phase) => {
            const phaseStart = parseISO(phase.start);
            const phaseEnd = parseISO(phase.end);
            const phaseWidth = Math.max(2, ((phaseEnd.getTime() - phaseStart.getTime()) / dayMs) * pxPerDay);
            return (
              <div
                key={phase.id}
                className={clsx(
                  "h-full rounded",
                  phase.type === "Mobilization"
                    ? "bg-[repeating-linear-gradient(45deg,rgba(255,255,255,0.35),rgba(255,255,255,0.35)_4px,transparent_4px,transparent_8px)]"
                    : "bg-white/20"
                )}
                style={{
                  width: phaseWidth,
                  borderInline: phase.type === "Mobilization" ? "1px solid rgba(255,255,255,0.45)" : undefined
                }}
                title={`${phase.label ?? phase.type}: ${phase.start} → ${phase.end}`}
              />
            );
          })}
        </div>
        {selected && (
          <div className="pointer-events-none absolute left-1/2 top-full mt-1 w-max -translate-x-1/2 rounded bg-black/70 px-2 py-1 text-[10px] font-semibold text-white">
            <div>{item.name}</div>
            <div className="text-[9px] font-normal text-white/80">
              Vessel days: {metrics.vesselDaysTotal.toFixed(1)} (Work: {metrics.workDays.toFixed(1)}, Mob: {metrics.mobilizationDays.toFixed(1)})
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TimelineCanvas({
  vessels,
  items,
  selectedItemId,
  onSelectItem,
  onMoveItem,
  filteredRegions,
  filteredLines
}: TimelineCanvasProps) {
  const filteredItems = useMemo(
    () =>
      items.filter(
        (item) => filteredLines.includes(item.line) && filteredRegions.includes(item.primaryRegion)
      ),
    [items, filteredLines, filteredRegions]
  );

  const fallbackStart = useMemo(() => new Date(), []);
  const minDate = useMemo(() => {
    const first = filteredItems
      .flatMap((item) => item.phases)
      .sort((a, b) => a.start.localeCompare(b.start))[0];
    return first ? parseISO(first.start) : fallbackStart;
  }, [filteredItems, fallbackStart]);

  const maxDate = useMemo(() => {
    const last = filteredItems
      .flatMap((item) => item.phases)
      .sort((a, b) => b.end.localeCompare(a.end))[0];
    return last ? parseISO(last.end) : addMonths(minDate, 12);
  }, [filteredItems, minDate]);

  const months = Math.max(12, differenceInCalendarMonths(maxDate, minDate) + 2);
  const timelineWidth = months * 30 * 30; // px

  const handleDragEnd = (event: DragEndEvent) => {
    const { over, active } = event;
    if (!over) return;
    const [vesselId, line] = String(over.id).split(":");
    onMoveItem(active.id as string, vesselId, line as Line);
  };

  const today = new Date();
  const showToday = today >= minDate && today <= maxDate;
  const todayOffset = ((today.getTime() - minDate.getTime()) / dayMs) * pxPerDay;

  return (
    <DndContext onDragEnd={handleDragEnd}>
      <TransformWrapper minScale={0.4} maxScale={4} initialScale={0.9} wheel={{ step: 0.1 }}>
        <TransformComponent>
          <div className="relative" style={{ width: timelineWidth }}>
            <TimeGrid minDate={minDate} months={months} />
            {showToday && (
              <div
                aria-hidden
                className="pointer-events-none absolute bottom-0 top-0 border-l border-dashed border-emerald-400/70"
                style={{ left: todayOffset }}
              >
                <span className="absolute -top-6 left-1/2 -translate-x-1/2 rounded bg-emerald-500/90 px-2 py-0.5 text-[10px] font-semibold text-slate-950">
                  Today
                </span>
              </div>
            )}
            {vessels.map((vessel) => (
              <div key={vessel.id} className="border-b border-white/5">
                <div className="sticky left-0 z-10 bg-slate-900/80 px-2 py-1 text-sm font-semibold backdrop-blur">
                  {vessel.name}
                </div>
                <div className="grid" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
                  {lines.map((line) => (
                    <Lane
                      key={line}
                      vesselId={vessel.id}
                      line={line}
                      items={filteredItems.filter((item) => item.vesselId === vessel.id && item.line === line)}
                      minDate={minDate}
                      selectedItemId={selectedItemId}
                      onSelectItem={onSelectItem}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </TransformComponent>
      </TransformWrapper>
    </DndContext>
  );
}

function Lane({
  vesselId,
  line,
  items,
  minDate,
  selectedItemId,
  onSelectItem
}: {
  vesselId: string;
  line: Line;
  items: ProspectItem[];
  minDate: Date;
  selectedItemId?: string;
  onSelectItem: (id: string) => void;
}) {
  const laneId = `${vesselId}:${line}`;
  const { setNodeRef, isOver } = useLaneDroppable(laneId);
  const laneHeight = Math.max(128, items.length * (barHeight + barGap) + lanePaddingY * 2);

  return (
    <div
      ref={setNodeRef}
      className={clsx(
        "relative border-x border-white/5",
        isOver ? "bg-white/5" : "bg-transparent"
      )}
      style={{ minHeight: laneHeight }}
    >
      <div className="absolute left-2 top-2 text-[10px] uppercase tracking-wide text-white/50">
        {laneLabels[line]}
      </div>
      <div className="relative h-full">
        {items.map((item, idx) => (
          <DraggableBar
            key={item.id}
            item={item}
            laneId={laneId}
            minDate={minDate}
            selected={selectedItemId === item.id}
            onSelect={() => onSelectItem(item.id)}
            order={idx}
          />
        ))}
      </div>
    </div>
  );
}

function TimeGrid({ minDate, months }: { minDate: Date; months: number }) {
  const cells = Array.from({ length: months });
  return (
    <div className="flex border-b border-white/10 text-xs text-white/60">
      {cells.map((_, idx) => {
        const labelDate = addMonths(minDate, idx);
        return (
          <div key={idx} className="w-[900px] border-r border-white/5 px-4 py-2">
            {format(labelDate, "MMM yyyy")}
          </div>
        );
      })}
    </div>
  );
}
