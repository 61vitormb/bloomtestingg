import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";
import {
  Activity,
  ArrowRight,
  CalendarDays,
  Check,
  Droplet,
  EyeOff,
  Moon,
  NotebookPen,
  Smile,
  Sparkles,
  Zap,
} from "lucide-react";
import { Bloomie } from "@/components/bloom/Bloomie";
import { BloomMark } from "@/components/bloom/BloomLogo";
import { CycleRing } from "@/components/bloom/CycleRing";
import type { FlowerSection } from "@/components/bloom/DayFlower";
import { DayStrip } from "@/components/bloom/DayStrip";
import { ErrorState, LoadingBloom } from "@/components/bloom/Feedback";
import { useLogSheet } from "@/components/bloom/LogSheetContext";
import { PHASE_INFO, moodLabel } from "@/domain/catalog";
import { addDays } from "@/domain/cycle";
import { currentBloomie, WELLBEING_BLOOMIES } from "@/domain/bloomies";
import { generateInsights } from "@/domain/insights";
import { contextualMessage } from "@/domain/messages";
import { decodeSymptoms } from "@/domain/metrics";
import { filterByDate, symptomFrequency } from "@/domain/statistics";
import {
  DEFAULT_ROUTINE,
  hoursLabel,
  routineProgress,
  sessionStats,
  sleepNights,
  sleepSummary,
} from "@/domain/wellbeing";
import { useCycleModel, useProfile } from "@/hooks/useBloomData";
import { useDeviceSettings } from "@/lib/device-settings";
import { formatShort, formatWeekdayLong, relativeDaysLabel } from "@/lib/format";
import { playSound } from "@/lib/sound";
import { toggleRoutine, useWellbeing } from "@/lib/wellbeing-store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/app/")({
  head: () => ({
    meta: [
      { title: "Seu dia — Bloom" },
      { name: "description", content: "Seu ciclo, humor, sono e autocuidado em um só lugar." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: HomeScreen,
});

const QUICK_LOG: { id: FlowerSection; label: string; icon: typeof Droplet }[] = [
  { id: "flow", label: "Fluxo", icon: Droplet },
  { id: "mood", label: "Humor", icon: Smile },
  { id: "symptoms", label: "Sintomas", icon: Activity },
  { id: "energy", label: "Energia", icon: Zap },
  { id: "sleep", label: "Sono", icon: Moon },
  { id: "notes", label: "Diário", icon: NotebookPen },
];

function greeting(now = new Date()): string {
  const h = now.getHours();
  return h < 5 ? "Boa noite" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}

function HomeScreen() {
  const navigate = useNavigate();
  const { openLog } = useLogSheet();
  const profile = useProfile();
  const device = useDeviceSettings();
  const wellbeing = useWellbeing();
  const model = useCycleModel();
  const { today, overview, preferences, dailyLogs, moodLogs } = model;
  const discreet = device.discreet;

  useEffect(() => {
    if (preferences.data?.onboarding_completed === false && !preferences.isFetching) {
      navigate({ to: "/onboarding", replace: true });
    }
  }, [preferences.data, preferences.isFetching, navigate]);

  const daily = useMemo(() => dailyLogs.data ?? [], [dailyLogs.data]);
  const moods = useMemo(() => moodLogs.data ?? [], [moodLogs.data]);
  const todayDaily = daily.find((l) => l.log_date === today) ?? null;
  const todayMood = moods.find((l) => l.log_date === today) ?? null;
  const decodedToday = decodeSymptoms(todayDaily?.symptoms);

  const moodsByDate = useMemo(() => new Map(moods.map((m) => [m.log_date, m.moods])), [moods]);
  const logged = useMemo(
    () => new Set([...daily, ...moods].map((l) => l.log_date)),
    [daily, moods],
  );
  const topSymptoms = useMemo(
    () => symptomFrequency(filterByDate(daily, addDays(today, -90), today)).slice(0, 4),
    [daily, today],
  );
  const insight = useMemo(
    () => generateInsights(model.records, daily, moods)[0] ?? null,
    [model.records, daily, moods],
  );
  const nights = useMemo(() => sleepNights(daily, addDays(today, -6), today), [daily, today]);
  const sleep = sleepSummary(nights);
  const lastNight = nights.find((n) => n.date === today) ?? null;
  const sessions = sessionStats(wellbeing.sessions, today);
  const breathToday = wellbeing.sessions.some((s) => s.date === today);
  const routine = routineProgress(DEFAULT_ROUTINE, new Set(wellbeing.routine[today] ?? []), {
    logged: logged.has(today),
    breath: breathToday,
    sleep:
      decodedToday.metrics.sleep_hours !== undefined ||
      decodedToday.metrics.sleep_quality !== undefined,
  });

  if (model.isLoading)
    return <LoadingBloom label="Acordando seus Bloomies…" className="min-h-[60vh]" />;
  if (model.isError) return <ErrorState onRetry={() => void model.refetch()} />;

  const message = contextualMessage(overview, logged.has(today));
  const phase = overview.phase ? PHASE_INFO[overview.phase] : null;
  const days = overview.daysUntilNextPeriod;
  const hero = currentBloomie(
    todayMood?.moods ?? [],
    discreet ? { ...overview, phase: null } : overview,
  );
  const name = profile.data?.display_name;

  let headline: string;
  if (overview.lastPeriodStart === null) headline = "Registre sua menstruação";
  else if (discreet) headline = "Ciclo em andamento";
  else if (overview.phase === "menstrual") headline = `Menstruação · dia ${overview.dayOfCycle}`;
  else if (days !== null && days > 1) headline = `${days} dias até a próxima menstruação`;
  else if (days === 1) headline = "Menstruação prevista para amanhã";
  else if (days === 0) headline = "Menstruação prevista para hoje";
  else if (days !== null)
    headline = `Menstruação ${Math.abs(days)} ${Math.abs(days) === 1 ? "dia" : "dias"} após a estimativa`;
  else headline = `Dia ${overview.dayOfCycle} do ciclo`;

  const moodToday = todayMood?.moods[0] ?? null;
  const sleepValue =
    lastNight?.hours != null
      ? hoursLabel(lastNight.hours)
      : sleep.avgHours !== null
        ? hoursLabel(sleep.avgHours)
        : "—";

  return (
    <div className="mx-auto max-w-5xl space-y-7">
      {/* Marca centralizada */}
      <header className="relative flex min-h-12 items-center justify-center animate-fade-up">
        <Link
          to="/app"
          aria-label="Bloom, início"
          className="press inline-flex items-center gap-2 rounded-full px-2 py-1"
        >
          <BloomMark animated className="size-10" />
          <span className="font-display text-2xl tracking-tight">bloom</span>
        </Link>
        <Link
          to="/app/calendario"
          aria-label="Abrir calendário"
          className="press absolute right-0 flex size-11 items-center justify-center rounded-full text-foreground hover:bg-secondary"
        >
          <CalendarDays className="size-5" aria-hidden="true" />
        </Link>
      </header>

      {/* Saudação */}
      <div className="animate-fade-up">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="eyebrow first-letter:uppercase">{formatWeekdayLong(today)}</p>
          {discreet ? (
            <Link
              to="/app/ajustes"
              className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs font-semibold text-muted-foreground"
            >
              <EyeOff className="size-3.5" aria-hidden="true" /> Modo discreto ativo
            </Link>
          ) : null}
        </div>
        <h1 className="font-display mt-1 text-[1.9rem] leading-tight md:text-4xl">
          {greeting()}
          {name ? `, ${name}` : ""}!
        </h1>
        <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-foreground">
          {overview.dayOfCycle && !discreet ? (
            <>
              Hoje é seu <strong className="text-foreground">{overview.dayOfCycle}º dia</strong>
              {phase ? (
                <>
                  {" "}
                  · fase <span style={{ color: phase.color }}>
                    {phase.label.toLowerCase()}
                  </span>{" "}
                  estimada
                </>
              ) : null}
              . {message.body}
            </>
          ) : (
            <>
              <strong className="text-foreground">{message.title}.</strong> {message.body}
            </>
          )}
        </p>
      </div>

      {/* Calendário horizontal */}
      <section aria-label="Seus próximos dias" className="animate-fade-up">
        <DayStrip
          today={today}
          moodsByDate={moodsByDate}
          marks={model}
          cycles={model.records}
          cycleLength={overview.cycleLength.value}
          periodLength={overview.periodLength.value}
          discreet={discreet}
          onSelect={(d) => openLog(d)}
        />
      </section>

      {/* Anel do ciclo com o personagem do momento */}
      <section aria-labelledby="hero-title" className="text-center">
        <div className="relative mx-auto w-full max-w-[330px] animate-scale-in">
          <div
            aria-hidden="true"
            className="absolute inset-[10%] rounded-full opacity-35 blur-3xl"
            style={{ background: hero.spec.color }}
          />
          <CycleRing
            cycleStart={overview.lastPeriodStart}
            cycleLength={overview.cycleLength.value}
            today={today}
            dayOfCycle={overview.dayOfCycle}
            recorded={model.recorded}
            predicted={model.predicted}
            fertile={model.fertile}
            ovulation={model.ovulation}
            loggedDays={logged}
            discreet={discreet}
            label={`${headline}${phase && !discreet ? `. Fase estimada: ${phase.label}` : ""}`}
            className="max-w-[330px]"
          >
            <div className="flex size-[108%] shrink-0 flex-col items-center justify-end rounded-full bg-card pb-[15%] shadow-[0_10px_30px_-12px_rgb(232_61_82/0.35)]">
              <p className="text-[10px] font-bold text-muted-foreground">
                Hoje, {formatShort(today)}
              </p>
              <p className="font-display mt-0.5 max-w-[80%] text-[15px] leading-tight text-balance">
                {headline}
              </p>
            </div>
          </CycleRing>
          <div
            key={hero.spec.id}
            className="bloomie-pop absolute top-[25%] left-1/2 -translate-x-1/2"
          >
            <Bloomie
              character={hero.spec}
              size={84}
              float
              interactive
              label={`Personagem do momento: ${hero.spec.name}`}
            />
          </div>
        </div>

        <p className="eyebrow mt-4">
          {hero.source === "mood"
            ? "Hoje você está"
            : hero.source === "phase"
              ? "Seu momento do ciclo"
              : "Olá!"}
        </p>
        <h2 id="hero-title" className="font-display text-2xl" style={{ color: hero.spec.color }}>
          {hero.source === "welcome" ? "Vamos começar?" : hero.spec.name}
        </h2>
        <p className="text-sm text-muted-foreground">
          {hero.source === "welcome" ? message.body : hero.spec.feeling}
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {overview.lastPeriodStart === null ? (
            <button
              type="button"
              onClick={() => openLog(today, "flow")}
              className="press inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground shadow-[var(--shadow-soft)]"
            >
              <Droplet className="size-4" aria-hidden="true" /> Registrar menstruação
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openLog(today)}
              className="press inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground shadow-[var(--shadow-soft)]"
            >
              Registrar o dia <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          )}
          <Link
            to="/app/humor"
            className="press inline-flex min-h-11 items-center rounded-full bg-secondary px-5 text-sm font-bold text-secondary-foreground"
          >
            Como você está?
          </Link>
        </div>
      </section>

      {/* Bolhas: humor, sono, respiração */}
      <nav
        aria-label="Bem-estar"
        className="mx-auto flex max-w-sm items-start justify-between px-1"
      >
        <Bubble
          to="/app/humor"
          label="Humor"
          value={moodToday ? moodLabel(moodToday) : "—"}
          character={moodToday ?? "neutral"}
          ghost={!moodToday}
        />
        <Bubble to="/app/sono" label="Sono" value={sleepValue} character="sleep" className="mt-8" />
        <Bubble
          to="/app/respirar"
          label="Respirar"
          value={sessions.weekCount ? `${sessions.weekCount} na semana` : "3 min"}
          character={WELLBEING_BLOOMIES.breath.id}
        />
      </nav>

      {/* Cartões deslizantes */}
      <section aria-label="Resumo">
        <ul className="scrollbar-none relative -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
          {!discreet ? (
            <li className="w-[78%] shrink-0 snap-center md:w-auto">
              <div className="h-full rounded-[1.6rem] bg-[#fce0e8] p-4">
                <p className="flex items-center gap-2 text-sm font-bold text-[#9b1c35]">
                  <Droplet className="size-4" aria-hidden="true" /> Próxima menstruação
                </p>
                <p className="font-display mt-1 text-xl">
                  {overview.nextPeriod ? formatShort(overview.nextPeriod.date) : "—"}
                </p>
                <p className="text-xs text-[#9b1c35]/75">
                  {overview.nextPeriod && days !== null
                    ? `${relativeDaysLabel(days)} · estimativa`
                    : "registre seu ciclo para estimar"}
                  {` · ciclo médio de ${overview.cycleLength.value} dias${overview.cycleLength.isFallback ? " (referência)" : ""}`}
                </p>
              </div>
            </li>
          ) : null}
          <li className="w-[78%] shrink-0 snap-center md:w-auto">
            <div className="h-full rounded-[1.6rem] bg-[#fff0f3] p-4">
              <p className="flex items-center gap-2 text-sm font-bold text-[#9b1c35]">
                <Activity className="size-4" aria-hidden="true" /> Sintomas mais frequentes
              </p>
              {topSymptoms.length ? (
                <ul className="mt-2 space-y-1.5">
                  {topSymptoms.slice(0, 3).map((s) => (
                    <li key={s.value} className="flex items-center gap-2 text-xs">
                      <span className="w-24 truncate font-semibold">{s.label}</span>
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white">
                        <span
                          className="block h-full rounded-full bg-[#f15b65]"
                          style={{ width: `${(s.count / topSymptoms[0]!.count) * 100}%` }}
                        />
                      </span>
                      <span className="w-6 text-right text-muted-foreground tabular-nums">
                        {s.count}×
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-xs text-muted-foreground">
                  Seus sintomas aparecerão aqui conforme você registrar.
                </p>
              )}
            </div>
          </li>
          <li className="w-[78%] shrink-0 snap-center md:w-auto">
            <Link
              to="/app/analise"
              className="press block h-full rounded-[1.6rem] border border-border bg-card p-4"
            >
              <p className="flex items-center gap-2 text-sm font-bold text-primary">
                <Sparkles className="size-4" aria-hidden="true" /> Insight pessoal
              </p>
              {insight ? (
                <>
                  <p className="mt-1 text-sm font-bold">{insight.title}</p>
                  <p className="line-clamp-3 text-xs text-muted-foreground">
                    {insight.body} Baseado em {insight.basedOn}; descritivo, não é diagnóstico.
                  </p>
                </>
              ) : (
                <p className="mt-1 text-xs text-muted-foreground">
                  Registre pelo menos dois ciclos para ver padrões dos seus dados.
                </p>
              )}
            </Link>
          </li>
        </ul>
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        {/* Rotina */}
        <section aria-labelledby="routine-title" className="bloom-card p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 id="routine-title" className="font-display text-lg">
                Rotina de autocuidado
              </h2>
              <p className="text-xs text-muted-foreground">
                {routine.count} de {routine.total} hoje
              </p>
            </div>
            <div className="relative size-11" aria-hidden="true">
              <svg viewBox="0 0 36 36" className="size-full -rotate-90">
                <circle cx="18" cy="18" r="15" fill="none" stroke="var(--muted)" strokeWidth="4" />
                <circle
                  cx="18"
                  cy="18"
                  r="15"
                  fill="none"
                  stroke="var(--primary)"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={`${(routine.pct / 100) * 94.2} 94.2`}
                  className="transition-[stroke-dasharray] duration-700"
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-[10px] font-extrabold">
                {routine.pct}%
              </span>
            </div>
          </div>
          <ul className="mt-2 divide-y divide-border">
            {DEFAULT_ROUTINE.map((item) => {
              const done = routine.done.has(item.id);
              const automatic =
                done && item.auto && !(wellbeing.routine[today] ?? []).includes(item.id);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={done}
                    disabled={Boolean(automatic)}
                    onClick={() => {
                      playSound(done ? "tap" : "save");
                      toggleRoutine(today, item.id);
                    }}
                    className="press flex min-h-14 w-full items-center gap-3 py-2 text-left"
                  >
                    <span
                      className={cn(
                        "flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-all",
                        done ? "border-primary bg-primary text-white" : "border-border",
                      )}
                    >
                      {done ? (
                        <Check
                          className="size-3.5 animate-scale-in"
                          strokeWidth={3}
                          aria-hidden="true"
                        />
                      ) : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className={cn(
                          "block text-sm font-bold",
                          done && "text-muted-foreground line-through decoration-primary/40",
                        )}
                      >
                        {item.title}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {automatic ? "Feito automaticamente pelos seus registros" : item.hint}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Registro rápido */}
        <section aria-labelledby="quick-title" className="bloom-card p-5">
          <h2 id="quick-title" className="font-display text-lg">
            Registro rápido
          </h2>
          <p className="text-xs text-muted-foreground">Toque para anotar o seu dia</p>
          <ul className="mt-4 grid grid-cols-3 gap-y-4">
            {QUICK_LOG.map((q) => {
              const filled =
                q.id === "flow"
                  ? Boolean(todayDaily?.flow_intensity) || model.recorded.has(today)
                  : q.id === "mood"
                    ? Boolean(todayMood?.moods.length)
                    : q.id === "symptoms"
                      ? decodedToday.physical.length + decodedToday.emotional.length > 0 ||
                        decodedToday.metrics.cramps !== undefined
                      : q.id === "energy"
                        ? decodedToday.metrics.energy !== undefined
                        : q.id === "sleep"
                          ? decodedToday.metrics.sleep_hours !== undefined ||
                            decodedToday.metrics.sleep_quality !== undefined
                          : Boolean(todayDaily?.notes);
              return (
                <li key={q.id} className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => openLog(today, q.id)}
                    aria-label={`${q.label}: ${filled ? "registrado hoje" : "registrar"}`}
                    className="press flex flex-col items-center gap-1.5 text-xs font-bold"
                  >
                    <span
                      className={cn(
                        "flex size-14 items-center justify-center rounded-full transition-colors",
                        filled
                          ? "bg-primary text-primary-foreground shadow-[var(--shadow-soft)]"
                          : "bg-secondary text-primary hover:bg-accent",
                      )}
                    >
                      <q.icon className="size-5" aria-hidden="true" />
                    </span>
                    {q.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
        Previsões são estimativas calculadas a partir dos seus registros. O Bloom não é método
        contraceptivo nem ferramenta de diagnóstico.
      </p>
    </div>
  );
}

/** Bolha redonda flutuante com um Bloomie, rótulo e valor (estilo das telas antigas). */
function Bubble({
  to,
  label,
  value,
  character,
  ghost,
  className,
}: {
  to: "/app/humor" | "/app/sono" | "/app/respirar";
  label: string;
  value: string;
  character: string;
  ghost?: boolean;
  className?: string;
}) {
  return (
    <Link
      to={to}
      aria-label={`${label}: ${value}`}
      className={cn(
        "press flex size-[6.25rem] flex-col items-center justify-center rounded-full bg-card shadow-[0_12px_30px_-14px_rgb(232_61_82/0.45)] transition-transform hover:-translate-y-0.5",
        className,
      )}
    >
      <Bloomie character={character} size={34} variant={ghost ? "ghost" : "solid"} blink={false} />
      <span className="mt-0.5 text-[11px] font-semibold text-muted-foreground">{label}</span>
      <span className="max-w-[5.2rem] truncate text-xs font-extrabold">{value}</span>
    </Link>
  );
}
