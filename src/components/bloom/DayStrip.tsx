import { useEffect, useRef } from "react";
import { addDays, cycleDayForDate, estimatePhase, type CycleRecord } from "@/domain/cycle";
import { dayBloomie } from "@/domain/bloomies";
import { formatWeekdayLong, formatWeekdayShort } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Bloomie } from "./Bloomie";

export interface DayStripMarks {
  recorded: ReadonlySet<string>;
  predicted: ReadonlySet<string>;
  fertile: ReadonlySet<string>;
  ovulation: ReadonlySet<string>;
}

/**
 * Calendário horizontal: dias anteriores e próximos, cada um com o Bloomie
 * que o representa (humor registrado > menstruação > estimativas > fase).
 * Estimativas aparecem como personagem "fantasma" (tracejado).
 */
export function DayStrip({
  today,
  moodsByDate,
  marks,
  cycles,
  cycleLength,
  periodLength,
  discreet,
  onSelect,
  before = 3,
  after = 7,
}: {
  today: string;
  moodsByDate: ReadonlyMap<string, readonly string[]>;
  marks: DayStripMarks;
  cycles: readonly CycleRecord[];
  cycleLength: number;
  periodLength: number;
  discreet?: boolean;
  onSelect: (iso: string) => void;
  before?: number;
  after?: number;
}) {
  const scroller = useRef<HTMLUListElement>(null);
  const days = Array.from({ length: before + after + 1 }, (_, i) => addDays(today, i - before));

  useEffect(() => {
    const el = scroller.current?.querySelector<HTMLElement>('[aria-current="date"]');
    el?.scrollIntoView({ inline: "center", block: "nearest" });
  }, []);

  return (
    <ul
      ref={scroller}
      aria-label="Próximos dias"
      className="scrollbar-none -mx-4 flex snap-x gap-2 overflow-x-auto px-4 pt-1 pb-2 md:mx-0 md:px-0"
    >
      {days.map((day, i) => {
        const cycleDay = cycleDayForDate(cycles, day);
        const facts = {
          moods: moodsByDate.get(day) ?? [],
          recorded: !discreet && marks.recorded.has(day),
          predicted: !discreet && marks.predicted.has(day),
          ovulation: !discreet && marks.ovulation.has(day),
          fertile: !discreet && marks.fertile.has(day),
          phase:
            !discreet && cycleDay !== null
              ? estimatePhase(cycleDay, cycleLength, periodLength)
              : null,
        };
        const { spec, kind, estimated } = dayBloomie(facts);
        const isToday = day === today;
        const label = `${formatWeekdayLong(day)}${spec ? `: ${kind === "mood" ? `humor ${spec.name}` : spec.name}${estimated ? " (estimativa)" : ""}` : ""}`;
        return (
          <li key={day} className="snap-center">
            <button
              type="button"
              onClick={() => onSelect(day)}
              aria-current={isToday ? "date" : undefined}
              aria-label={label}
              data-day={day}
              className={cn(
                "press flex w-[62px] flex-col items-center gap-1 rounded-[1.4rem] border px-1 pt-2 pb-2.5 transition-colors",
                isToday
                  ? "border-transparent bg-ink text-ink-foreground shadow-[var(--shadow-lift)]"
                  : "border-border bg-card hover:bg-secondary",
              )}
            >
              <span
                className={cn(
                  "text-[11px] font-bold uppercase",
                  isToday ? "opacity-80" : "text-muted-foreground",
                )}
              >
                {isToday ? "Hoje" : formatWeekdayShort(day)}
              </span>
              <span className="flex h-9 items-center justify-center">
                {spec ? (
                  <Bloomie
                    character={spec}
                    size={kind === "phase" ? 26 : 34}
                    variant={estimated && kind !== "phase" ? "ghost" : "solid"}
                    blink={false}
                    delay={i * 0.3}
                    className={kind === "phase" ? "opacity-60" : undefined}
                  />
                ) : (
                  <span className="size-2 rounded-full bg-border" aria-hidden="true" />
                )}
              </span>
              <span className="text-sm font-extrabold tabular-nums">{Number(day.slice(8))}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
