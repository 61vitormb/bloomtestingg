import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, BarChart3, Check, ChevronLeft, ChevronRight } from "lucide-react";
import { MOOD_OPTIONS, moodLabel } from "@/domain/catalog";
import { MOOD_BLOOMIES, moodPeriodSummary } from "@/domain/bloomies";
import { Bloomie } from "@/components/bloom/Bloomie";
import { MoodShape } from "@/components/bloom/MoodShape";
import { ErrorState, LoadingBloom } from "@/components/bloom/Feedback";
import { WEEKDAY_LETTERS, buildMonthGrid } from "@/components/bloom/MiniMonth";
import { formatMonthYear, formatShort, formatWeekdayLong, todayISO } from "@/lib/format";
import { useLogSheet } from "@/components/bloom/LogSheetContext";
import { useMoodLogs, useSaveMoodLog } from "@/hooks/useBloomData";
import { playSound } from "@/lib/sound";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/app/humor")({
  head: () => ({
    meta: [
      { title: "Humor — Bloom" },
      { name: "description", content: "Escolha o Bloomie que representa como você está." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MoodScreen,
});

function MoodScreen() {
  const today = todayISO();
  const moodLogs = useMoodLogs();
  const saveMood = useSaveMoodLog();
  const { openLog } = useLogSheet();
  const existing = moodLogs.data?.find((log) => log.log_date === today) ?? null;
  const [moods, setMoods] = useState<string[]>([]);
  const [focus, setFocus] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const [cursor, setCursor] = useState(() => ({
    year: Number(today.slice(0, 4)),
    month: Number(today.slice(5, 7)) - 1,
  }));

  useEffect(() => {
    if (moodLogs.data) {
      setMoods(existing?.moods ?? []);
      setFocus((f) => f ?? existing?.moods[0] ?? null);
    }
  }, [moodLogs.data, existing]);

  const monthPrefix = `${cursor.year}-${String(cursor.month + 1).padStart(2, "0")}`;
  const monthLogs = useMemo(
    () => (moodLogs.data ?? []).filter((m) => m.log_date.startsWith(monthPrefix)),
    [moodLogs.data, monthPrefix],
  );
  const summary = useMemo(() => moodPeriodSummary(monthLogs), [monthLogs]);
  const cells = useMemo(() => buildMonthGrid(cursor.year, cursor.month), [cursor]);

  if (moodLogs.isLoading) return <LoadingBloom className="min-h-[60vh]" />;
  if (moodLogs.isError) return <ErrorState onRetry={() => void moodLogs.refetch()} />;

  function toggle(value: string) {
    const selected = !moods.includes(value);
    const next = selected ? [...moods, value] : moods.filter((m) => m !== value);
    setMoods(next);
    setFocus(selected ? value : (next[next.length - 1] ?? null));
    playSound(selected ? "save" : "tap");
    setJustSaved(false);
    saveMood.mutate(
      {
        log_date: today,
        moods: next,
        intensity: next.length ? (existing?.intensity ?? null) : null,
        notes: existing?.notes ?? "",
      },
      { onSuccess: () => setJustSaved(true) },
    );
  }

  const hero = focus && MOOD_BLOOMIES[focus] ? MOOD_BLOOMIES[focus] : null;
  const dominant = summary.dominant ? MOOD_BLOOMIES[summary.dominant] : null;

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      {/* Palco do personagem */}
      <section aria-labelledby="mood-title" className="text-center animate-fade-up">
        <p className="text-sm text-muted-foreground first-letter:uppercase">
          {formatWeekdayLong(today)}
        </p>
        <h1
          id="mood-title"
          className="font-display mx-auto mt-2 max-w-sm text-[1.9rem] leading-tight text-primary md:text-4xl"
        >
          Como você está?
        </h1>
        <p className="text-sm text-muted-foreground">Como você está se sentindo hoje?</p>

        <div className="relative mx-auto mt-6 flex size-52 items-center justify-center rounded-full bg-card shadow-[0_18px_40px_-18px_rgb(232_61_82/0.55)]">
          {hero ? (
            <div key={hero.id} className="bloomie-pop">
              <Bloomie
                character={hero}
                size={150}
                float
                interactive
                label={`Você escolheu: ${hero.name}`}
              />
            </div>
          ) : (
            <Bloomie character="neutral" size={130} variant="ghost" float />
          )}
        </div>
        <p className="font-display mt-4 text-2xl" aria-live="polite">
          {hero ? hero.name : "Escolha um Bloomie"}
        </p>
        <p className="text-sm text-muted-foreground">
          {hero ? hero.feeling : "Toque em um humor para registrar. Pode escolher mais de um."}
        </p>
        <p className="mt-1 h-5 text-xs font-bold" aria-live="polite">
          {saveMood.isPending ? (
            <span className="text-muted-foreground">Salvando…</span>
          ) : saveMood.isError ? (
            <span className="text-destructive">Não foi possível salvar. Toque novamente.</span>
          ) : justSaved || moods.length ? (
            <span className="inline-flex items-center gap-1 text-primary">
              <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />{" "}
              {moods.length
                ? `Registrado: ${moods.map(moodLabel).join(", ")}`
                : "Humor de hoje removido"}
            </span>
          ) : null}
        </p>
      </section>

      {/* Carrossel de personagens */}
      <section aria-label="Escolha seu humor">
        <ul className="scrollbar-none relative -mx-4 flex snap-x gap-3 overflow-x-auto px-4 py-3 md:mx-0 md:flex-wrap md:justify-center md:overflow-visible md:px-0">
          {MOOD_OPTIONS.map((option, i) => {
            const active = moods.includes(option.value);
            return (
              <li key={option.value} className="snap-center">
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggle(option.value)}
                  className="press group flex w-[4.75rem] flex-col items-center gap-1.5"
                >
                  <span
                    className={cn(
                      "relative flex size-[4.25rem] items-center justify-center rounded-full transition-all duration-300 group-hover:-translate-y-1",
                      active ? "bg-card shadow-[var(--shadow-lift)]" : "bg-secondary",
                    )}
                    style={active ? { boxShadow: `0 0 0 2.5px ${option.color}` } : undefined}
                  >
                    <MoodShape mood={option.value} size={46} delay={i * 0.35} />
                    {active ? (
                      <span
                        className="absolute -top-0.5 -right-0.5 flex size-5 items-center justify-center rounded-full text-white animate-scale-in"
                        style={{ background: option.color }}
                      >
                        <Check className="size-3" strokeWidth={3} aria-hidden="true" />
                      </span>
                    ) : null}
                  </span>
                  <span
                    className={cn(
                      "text-xs font-bold",
                      active ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {option.label}
                  </span>
                  <span className="sr-only">{MOOD_BLOOMIES[option.value]?.feeling}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Ações */}
      <div className="mx-auto grid max-w-2xl grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => openLog(today, "symptoms")}
          className="press flex min-h-28 flex-col justify-between rounded-[1.6rem] border border-border bg-card p-4 text-left"
        >
          <span className="text-base font-extrabold">Registrar sintomas</span>
          <span className="flex size-9 items-center justify-center self-end rounded-full bg-secondary text-primary">
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </span>
        </button>
        <Link
          to="/app/estatisticas"
          className="press flex min-h-28 flex-col justify-between rounded-[1.6rem] border border-border bg-card p-4"
        >
          <span className="text-base font-extrabold">Ver estatísticas de humor</span>
          <span className="flex size-9 items-center justify-center self-end rounded-full bg-secondary text-primary">
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </span>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        {/* Calendário de humor */}
        <section aria-labelledby="mood-month" className="bloom-card p-5">
          <div className="flex items-center justify-between">
            <h2 id="mood-month" className="font-display text-lg">
              Calendário de humor
            </h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Mês anterior"
                className="flex size-9 items-center justify-center rounded-full hover:bg-secondary"
                onClick={() =>
                  setCursor(({ year, month }) =>
                    month === 0 ? { year: year - 1, month: 11 } : { year, month: month - 1 },
                  )
                }
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
              </button>
              <span className="min-w-32 text-center text-sm font-bold first-letter:uppercase">
                {formatMonthYear(cursor.year, cursor.month)}
              </span>
              <button
                type="button"
                aria-label="Próximo mês"
                className="flex size-9 items-center justify-center rounded-full hover:bg-secondary"
                onClick={() =>
                  setCursor(({ year, month }) =>
                    month === 11 ? { year: year + 1, month: 0 } : { year, month: month + 1 },
                  )
                }
              >
                <ChevronRight className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>
          <div
            className="mt-4 grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-muted-foreground"
            aria-hidden="true"
          >
            {WEEKDAY_LETTERS.map((d, i) => (
              <span key={i}>{d}</span>
            ))}
          </div>
          <ul key={monthPrefix} className="mt-1 grid grid-cols-7 gap-1.5 animate-fade-in">
            {cells.map((iso, i) => {
              if (!iso) return <li key={`e${i}`} aria-hidden="true" />;
              const log = monthLogs.find((m) => m.log_date === iso);
              const first = log?.moods.find((m) => MOOD_BLOOMIES[m]);
              return (
                <li
                  key={iso}
                  className={cn(
                    "flex aspect-square flex-col items-center justify-center rounded-2xl",
                    iso === today ? "bg-accent" : "bg-secondary/40",
                  )}
                >
                  {first ? (
                    <MoodShape mood={first} size={30} delay={i * 0.2} />
                  ) : (
                    <span
                      className={cn(
                        "text-xs font-bold tabular-nums",
                        iso > today ? "text-muted-foreground/50" : "text-muted-foreground",
                      )}
                    >
                      {Number(iso.slice(8))}
                    </span>
                  )}
                  <span className="sr-only">
                    {formatShort(iso)}:{" "}
                    {first ? log!.moods.map(moodLabel).join(", ") : "sem registro"}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Resumo emocional */}
        <div className="space-y-4">
          <section
            aria-labelledby="mood-summary"
            className="bloom-card relative overflow-hidden p-5"
          >
            <p className="eyebrow relative z-10">Resumo do mês</p>
            <h2 id="mood-summary" className="font-display relative z-10 text-2xl text-primary">
              {dominant ? `${dominant.name}!` : "Ainda sem dados"}
            </h2>
            <p className="relative z-10 max-w-[62%] text-sm text-muted-foreground">
              {dominant
                ? `${dominant.name} foi o humor mais registrado: ${summary.dominantCount} de ${summary.daysLogged} dias.`
                : "Registre seu humor para ver o resumo deste mês."}
            </p>
            <Bloomie
              character={dominant ?? MOOD_BLOOMIES["calm"]!}
              size={96}
              float
              className="absolute right-2 bottom-1"
            />
          </section>
          <div className="grid grid-cols-2 gap-3">
            <div className="bloom-card p-4">
              <p className="eyebrow">Dias leves</p>
              <p className="font-display mt-1 text-2xl">
                {summary.lightDaysPct !== null ? `${summary.lightDaysPct}%` : "—"}
              </p>
              <p className="text-[11px] text-muted-foreground">humor médio neutro ou positivo</p>
            </div>
            <div className="bloom-card p-4">
              <p className="eyebrow">Estabilidade</p>
              <p className="font-display mt-1 text-2xl">
                {summary.stabilityPct !== null ? `${summary.stabilityPct}%` : "—"}
              </p>
              <p className="text-[11px] text-muted-foreground">
                dias seguidos sem grandes mudanças
              </p>
            </div>
          </div>
          <Link
            to="/app/estatisticas"
            className="press flex min-h-12 items-center justify-center gap-2 rounded-full bg-ink font-bold text-ink-foreground"
          >
            <BarChart3 className="size-4" aria-hidden="true" /> Insights de humor
          </Link>
          <p className="text-center text-[11px] text-muted-foreground">
            Indicadores descritivos dos seus registros, sem valor diagnóstico.
          </p>
        </div>
      </div>
    </div>
  );
}
