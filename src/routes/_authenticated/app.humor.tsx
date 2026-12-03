import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { BarChart3, Check, ChevronLeft, ChevronRight } from "lucide-react";
import { MOOD_OPTIONS, moodLabel } from "@/domain/catalog";
import { MOOD_BLOOMIES, moodPeriodSummary } from "@/domain/bloomies";
import { Bloomie } from "@/components/bloom/Bloomie";
import { MoodShape } from "@/components/bloom/MoodShape";
import { ErrorState, LoadingBloom } from "@/components/bloom/Feedback";
import { WEEKDAY_LETTERS, buildMonthGrid } from "@/components/bloom/MiniMonth";
import { formatMonthYear, formatShort, todayISO } from "@/lib/format";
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
    <div className="space-y-8">
      {/* Palco do personagem */}
      <section
        aria-labelledby="mood-title"
        className="relative overflow-hidden rounded-[2.5rem] px-6 pt-8 pb-6 text-center shadow-[var(--shadow-soft)] animate-fade-up"
        style={{
          background: hero
            ? `radial-gradient(80% 70% at 50% 35%, color-mix(in oklab, ${hero.color} 35%, white) 0%, transparent 70%), linear-gradient(180deg, color-mix(in oklab, ${hero.color} 14%, white) 0%, var(--card) 100%)`
            : "var(--gradient-blush)",
        }}
      >
        <p className="eyebrow">Humor de hoje</p>
        <h1 id="mood-title" className="font-display mt-1 text-[2rem] leading-tight md:text-4xl">
          Como você está?
        </h1>
        <div className="mx-auto mt-4 flex h-[190px] items-center justify-center">
          {hero ? (
            <div key={hero.id} className="bloomie-pop">
              <Bloomie
                character={hero}
                size={180}
                float
                glow
                interactive
                label={`Você escolheu: ${hero.name}`}
              />
            </div>
          ) : (
            <div className="flex items-end gap-1 opacity-80">
              {(["calm", "happy", "tired"] as const).map((id, i) => (
                <Bloomie key={id} character={id} size={i === 1 ? 140 : 90} float delay={i * 0.6} />
              ))}
            </div>
          )}
        </div>
        <p className="font-display text-2xl" aria-live="polite">
          {hero ? hero.name : "Escolha um Bloomie"}
        </p>
        <p className="text-sm text-muted-foreground">
          {hero
            ? hero.feeling
            : "Toque no personagem que mais combina com você agora. Pode escolher mais de um."}
        </p>
        <p className="mt-2 h-5 text-xs font-bold" aria-live="polite">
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

      {/* Seleção de personagens */}
      <section aria-label="Escolha seu humor">
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6 stagger">
          {MOOD_OPTIONS.map((option, i) => {
            const active = moods.includes(option.value);
            return (
              <li key={option.value}>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggle(option.value)}
                  className={cn(
                    "press group relative flex w-full flex-col items-center gap-1.5 rounded-[1.75rem] border px-2 pt-3 pb-3 transition-all duration-300",
                    active
                      ? "border-transparent bg-card shadow-[var(--shadow-lift)]"
                      : "border-border bg-card/60 hover:bg-card",
                  )}
                  style={
                    active
                      ? { boxShadow: `0 0 0 2.5px ${option.color}, var(--shadow-lift)` }
                      : undefined
                  }
                >
                  <span
                    className={cn(
                      "transition-transform duration-300 group-hover:-translate-y-1",
                      active && "scale-110",
                    )}
                  >
                    <MoodShape mood={option.value} size={64} delay={i * 0.35} />
                  </span>
                  <span className="text-sm font-extrabold">{option.label}</span>
                  <span className="sr-only">{MOOD_BLOOMIES[option.value]?.feeling}</span>
                  {active ? (
                    <span
                      className="absolute top-2 right-2 flex size-6 items-center justify-center rounded-full text-white animate-scale-in"
                      style={{ background: option.color }}
                    >
                      <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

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
            className="pink-gradient grain relative overflow-hidden rounded-[2rem] p-5 text-white shadow-[var(--shadow-soft)]"
          >
            <p className="relative z-10 text-xs font-bold tracking-wide uppercase opacity-90">
              Resumo do mês
            </p>
            <h2 id="mood-summary" className="font-display relative z-10 text-3xl">
              {dominant ? `${dominant.name}!` : "Ainda sem dados"}
            </h2>
            <p className="relative z-10 max-w-[60%] text-sm text-white/90">
              {dominant
                ? `${dominant.name} foi o humor mais registrado: ${summary.dominantCount} de ${summary.daysLogged} dias.`
                : "Registre seu humor para ver o resumo deste mês."}
            </p>
            <Bloomie
              character={dominant ?? MOOD_BLOOMIES["calm"]!}
              size={110}
              float
              className="absolute -right-2 -bottom-3"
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
