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

const PHASE_TINT: Record<CyclePhase, string> = {
  menstrual: "bg-phase-menstrual-soft/45",
  follicular: "bg-phase-follicular-soft/45",
  ovulatory: "bg-phase-ovulatory-soft/45",
  luteal: "bg-phase-luteal-soft/45",
};

/**
 * Célula de dia com a mesma linguagem visual em todo o app: número + Bloomie.
 * Registrado = personagem sólido; estimativa = personagem tracejado ("fantasma");
 * fase estimada = fundo levemente tingido.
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
  const showBloomie = spec && kind !== "phase" && kind !== "fertile";
  const dims =
    size === "sm"
      ? "h-12 w-9"
      : size === "lg"
        ? "h-[58px] w-full max-w-[64px] md:h-[78px]"
        : "h-14 w-11";
  const bloomieSize = size === "lg" ? 30 : 22;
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
      className={cn(
        "press relative mx-auto flex flex-col items-center justify-start gap-0.5 rounded-2xl pt-1 transition-all duration-200",
        dims,
        isRecorded
          ? "bg-phase-menstrual-soft"
          : isFertile
            ? "bg-phase-ovulatory-soft"
            : phase && !isPredicted
              ? PHASE_TINT[phase]
              : "hover:bg-secondary",
        isToday && "ring-2 ring-foreground/80",
        selected && "z-10 scale-105 bg-card shadow-[var(--shadow-lift)] ring-2 ring-primary",
      )}
    >
      <span
        className={cn(
          "text-[11px] leading-none font-extrabold tabular-nums md:text-xs",
          isRecorded
            ? "text-phase-menstrual"
            : isToday
              ? "text-foreground"
              : "text-muted-foreground",
        )}
      >
        {Number(iso.slice(-2))}
      </span>
      {showBloomie ? (
        <Bloomie
          character={spec}
          size={bloomieSize}
          variant={estimated ? "ghost" : "solid"}
          blink={false}
        />
      ) : isFertile ? (
        <span className="mt-1.5 size-2 rounded-full bg-phase-ovulatory/60" aria-hidden="true" />
      ) : marks.logged.has(iso) ? (
        <span className="mt-1.5 size-1.5 rounded-full bg-primary" aria-hidden="true" />
      ) : null}
    </button>
  );
}

export function CalendarLegend({ className }: { className?: string }) {
  const items = [
    {
      label: "Menstruação registrada",
      el: <Bloomie character="phase-menstrual" size={22} blink={false} />,
    },
    {
      label: "Menstruação estimada",
      el: <Bloomie character="phase-menstrual" size={22} variant="ghost" />,
    },
    {
      label: "Ovulação estimada",
      el: <Bloomie character="phase-ovulatory" size={22} variant="ghost" />,
    },
    {
      label: "Janela fértil estimada",
      el: (
        <span className="size-4 rounded-md bg-phase-ovulatory-soft ring-1 ring-phase-ovulatory/40" />
      ),
    },
    { label: "Humor registrado", el: <Bloomie character="happy" size={22} blink={false} /> },
    {
      label: "Folicular (estim.)",
      el: <span className="size-4 rounded-md bg-phase-follicular-soft" />,
    },
    { label: "Lútea (estim.)", el: <span className="size-4 rounded-md bg-phase-luteal-soft" /> },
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
