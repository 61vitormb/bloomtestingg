import { addDays, toISODate, weekdayOf, type CyclePhase } from "@/domain/cycle";
import { dayBloomie } from "@/domain/bloomies";
import { PHASE_INFO } from "@/domain/catalog";
import { Bloomie } from "./Bloomie";
import { formatWeekdayLong } from "@/lib/format";
import { cn } from "@/lib/utils";

export const WEEKDAY_LETTERS = ["D", "S", "T", "Q", "Q", "S", "S"];

export function buildMonthGrid(year: number, month: number): (string | null)[] {
  const firstISO = toISODate(new Date(Date.UTC(year, month, 1, 12)));
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0, 12)).getUTCDate();
  const cells: (string | null)[] = Array.from({ length: weekdayOf(firstISO) }, () => null);
  for (let day = 0; day < daysInMonth; day += 1) cells.push(addDays(firstISO, day));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export interface DayMarks {
  recorded: ReadonlySet<string>;
  predicted: ReadonlySet<string>;
  fertile: ReadonlySet<string>;
  ovulation: ReadonlySet<string>;
  logged: ReadonlySet<string>;
}

/**
 * Célula de dia minimalista: círculo cheio = menstruação registrada; tracejado =
 * estimativa; contorno = período fértil; o Bloomie do humor aparece pequeno
 * embaixo do número. A fase estimada continua no rótulo acessível.
 */
export function DayCell({
  iso,
  marks,
  today,
  selected,
  onSelect,
  size = "md",
  moods = [],
  phase = null,
}: {
  iso: string;
  marks: DayMarks;
  today: string;
  selected?: boolean;
  onSelect?: (iso: string) => void;
  size?: "sm" | "md" | "lg";
  moods?: readonly string[];
  phase?: CyclePhase | null;
}) {
  const isRecorded = marks.recorded.has(iso);
  const isPredicted = !isRecorded && marks.predicted.has(iso);
  const isFertile = !isRecorded && !isPredicted && marks.fertile.has(iso);
  const isOvulation = marks.ovulation.has(iso) && isFertile;
  const isToday = iso === today;
  const { spec, kind, estimated } = dayBloomie({
    moods,
    recorded: isRecorded,
    predicted: isPredicted,
    ovulation: isOvulation,
    fertile: isFertile,
    phase,
  });
  const status = [
    isRecorded && "menstruação registrada",
    isPredicted && "menstruação estimada",
    isOvulation ? "ovulação estimada" : isFertile && "janela fértil estimada",
    kind === "mood" && spec ? `humor ${spec.name}` : marks.logged.has(iso) && "com registro",
    !isRecorded &&
      !isPredicted &&
      !isFertile &&
      phase &&
      `fase ${PHASE_INFO[phase].label.toLowerCase()} estimada`,
  ]
    .filter(Boolean)
    .join(", ");
  const showMood = spec && kind === "mood";
  const circle =
    size === "sm"
      ? "size-8 text-xs"
      : size === "lg"
        ? "size-10 text-sm md:size-12"
        : "size-9 text-sm";
  return (
    <button
      type="button"
      onClick={() => onSelect?.(iso)}
      aria-pressed={selected}
      aria-current={isToday ? "date" : undefined}
      aria-label={`${formatWeekdayLong(iso)}${status ? `: ${status}` : ""}`}
      data-day={iso}
      data-kind={
        isRecorded ? "recorded" : isPredicted ? "predicted" : isFertile ? "fertile" : "none"
      }
      className="press group relative mx-auto flex flex-col items-center gap-0.5 py-0.5"
    >
      <span
        className={cn(
          "flex items-center justify-center rounded-full font-bold tabular-nums transition-all duration-200",
          circle,
          isRecorded
            ? "bg-[#f15b65] text-white shadow-[0_6px_14px_-6px_rgb(232_61_82/0.7)]"
            : isOvulation
              ? "bg-[#f8b5cc] text-[#9b1c35]"
              : isPredicted
                ? "border-2 border-dashed border-[#f15b65]/60 text-[#e83d52]"
                : isFertile
                  ? "border-2 border-[#f47ba8]/70 text-foreground"
                  : isToday
                    ? "border-2 border-[#e83d52] text-foreground"
                    : "text-foreground group-hover:bg-secondary",
          isToday &&
            (isRecorded || isFertile || isPredicted || isOvulation) &&
            "ring-2 ring-[#e83d52] ring-offset-2 ring-offset-card",
          selected && !isToday && "ring-2 ring-foreground/70 ring-offset-2 ring-offset-card",
        )}
      >
        {Number(iso.slice(-2))}
      </span>
      <span className="flex h-4 items-center justify-center" aria-hidden="true">
        {showMood ? (
          <Bloomie character={spec} size={size === "lg" ? 18 : 15} blink={false} />
        ) : marks.logged.has(iso) ? (
          <span className="size-1.5 rounded-full bg-primary/70" />
        ) : null}
      </span>
    </button>
  );
}

export function CalendarLegend({ className }: { className?: string }) {
  const items = [
    {
      label: "Menstruação",
      el: <span className="size-4 rounded-full bg-[#f15b65]" />,
    },
    {
      label: "Menstruação estimada",
      el: <span className="size-4 rounded-full border-2 border-dashed border-[#f15b65]/60" />,
    },
    {
      label: "Período fértil",
      el: <span className="size-4 rounded-full border-2 border-[#f47ba8]/70" />,
    },
    { label: "Ovulação estimada", el: <span className="size-4 rounded-full bg-[#f8b5cc]" /> },
    { label: "Hoje", el: <span className="size-4 rounded-full border-2 border-[#e83d52]" /> },
    { label: "Humor registrado", el: <Bloomie character="happy" size={18} blink={false} /> },
  ];
  return (
    <ul
      className={cn(
        "flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold text-muted-foreground",
        className,
      )}
      aria-label="Legenda do calendário"
    >
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5">
          <span className="flex size-6 items-center justify-center" aria-hidden="true">
            {i.el}
          </span>
          {i.label}
        </li>
      ))}
    </ul>
  );
}
