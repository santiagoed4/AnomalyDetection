import { useMemo, CSSProperties } from "react";
import { addMonths, differenceInCalendarMonths, format, parseISO } from "date-fns";
import type { Line, ProspectItem, Region, Vessel } from "../types";
import { laneBadge, laneLabels, regionColors } from "../state/store";
import clsx from "clsx";
import { TransformComponent, TransformWrapper } from "react-zoom-pan-pinch";
import { DndContext, DragEndEvent, useDraggable, useDroppable } from "@dnd-kit/core";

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
}

const lines: Line[] = ["Secured", "CommercialBase", "Alternative"];
const dayMs = 1000 * 60 * 60 * 24;
const pxPerDay = 30;

function useLaneDroppable(id: string) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return { setNodeRef, isOver };
}

function DraggableBar({ item, laneId, minDate, selected, onSelect }: BarProps) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({ id: item.id, data: { laneId } });
  const start = parseISO(item.phases[0].start);
  const end = parseISO(item.phases[item.phases.length - 1].end);
  const left = ((start.getTime() - minDate.getTime()) / dayMs) * pxPerDay;
  const width = Math.max(4, ((end.getTime() - start.getTime()) / dayMs) * pxPerDay);
  const style: CSSProperties = {
    left,
    transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined
  };
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      style={style}
      className={clsx("absolute top-1 cursor-grab active:cursor-grabbing", selected && "z-10")}
      onClick={onSelect}
    >
      <div
        className={clsx(
          "rounded border p-1 text-xs shadow-lg transition",
          item.line === "Alternative" ? "border-dashed border-white/40" : "border-white/40",
          selected ? "ring-2 ring-white" : "hover:ring-1 hover:ring-white/40"
        )}
        style={{ width, backgroundColor: regionColors[item.primaryRegion], position: "relative" }}
      >
        <div className="absolute -left-3 top-1/2 -translate-y-1/2 text-[10px] font-bold">
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-950/80">
            {laneBadge[item.line]}
          </span>
        </div>
        <div className="flex gap-1">
          {item.phases.map((phase) => {
            const phaseStart = parseISO(phase.start);
            const phaseEnd = parseISO(phase.end);
            const phaseWidth = Math.max(2, ((phaseEnd.getTime() - phaseStart.getTime()) / dayMs) * pxPerDay);
            return (
              <div
                key={phase.id}
                className={clsx(
                  "h-5 rounded",
                  phase.type === "Mobilization"
                    ? "bg-[repeating-linear-gradient(45deg,rgba(255,255,255,0.3),rgba(255,255,255,0.3)_4px,transparent_4px,transparent_8px)]"
                    : "bg-white/20"
                )}
                style={{
                  width: phaseWidth,
                  borderInline: phase.type === "Mobilization" ? "1px solid rgba(255,255,255,0.4)" : undefined
                }}
                title={`${phase.label ?? phase.type}: ${phase.start} → ${phase.end}`}
              />
            );
          })}
        </div>
        {selected && (
          <div className="mt-1 text-[10px] font-semibold">
            {item.name}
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

  const minDate = useMemo(() => {
    const first = filteredItems.flatMap((item) => item.phases).sort((a, b) => a.start.localeCompare(b.start))[0];
    return first ? parseISO(first.start) : new Date();
  }, [filteredItems]);

  const maxDate = useMemo(() => {
    const last = filteredItems.flatMap((item) => item.phases).sort((a, b) => b.end.localeCompare(a.end))[0];
    return last ? parseISO(last.end) : addMonths(new Date(), 12);
  }, [filteredItems]);

  const months = Math.max(12, differenceInCalendarMonths(maxDate, minDate) + 2);
  const timelineWidth = months * 30 * 30; // px

  const handleDragEnd = (event: DragEndEvent) => {
    const { over, active } = event;
    if (!over) return;
    const [vesselId, line] = String(over.id).split(":");
    onMoveItem(active.id as string, vesselId, line as Line);
  };

  return (
    <DndContext onDragEnd={handleDragEnd}>
      <TransformWrapper minScale={0.4} maxScale={4} initialScale={0.9} wheel={{ step: 0.1 }}>
        <TransformComponent>
          <div className="relative" style={{ width: timelineWidth }}>
            <TimeGrid minDate={minDate} months={months} />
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

  return (
    <div
      ref={setNodeRef}
      className={clsx(
        "relative h-32 border-x border-white/5",
        isOver ? "bg-white/5" : "bg-white/0"
      )}
    >
      <div className="absolute left-2 top-2 text-[10px] uppercase tracking-wide text-white/50">
        {laneLabels[line]}
      </div>
      <div className="relative h-full">
        {items.map((item) => (
          <DraggableBar
            key={item.id}
            item={item}
            laneId={laneId}
            minDate={minDate}
            daysTotal={item.phases.length}
            selected={selectedItemId === item.id}
            onSelect={() => onSelectItem(item.id)}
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
