import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";
import {
  Activity,
  ArrowRight,
  Check,
  Droplet,
  EyeOff,
  Moon,
  NotebookPen,
  Play,
  Smile,
  Zap,
} from "lucide-react";
import { Bloomie } from "@/components/bloom/Bloomie";
import { CycleRing } from "@/components/bloom/CycleRing";
import type { FlowerSection } from "@/components/bloom/DayFlower";
import { DayStrip } from "@/components/bloom/DayStrip";
import { ErrorState, LoadingBloom } from "@/components/bloom/Feedback";
import { useLogSheet } from "@/components/bloom/LogSheetContext";
import { MoodShape } from "@/components/bloom/MoodShape";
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

  const daily = dailyLogs.data ?? [];
  const moods = moodLogs.data ?? [];
  const todayDaily = daily.find((l) => l.log_date === today) ?? null;
  const todayMood = moods.find((l) => l.log_date === today) ?? null;
  const decodedToday = decodeSymptoms(todayDaily?.symptoms);

  const moodsByDate = useMemo(() => new Map(moods.map((m) => [m.log_date, m.moods])), [moods]);
  const logged = useMemo(
    () => new Set([...daily, ...moods].map((l) => l.log_date)),
    [daily, moods],
  );
  const recentMoods = useMemo(
    () =>
      moods
        .filter((m) => m.moods.length && m.log_date >= addDays(today, -6) && m.log_date <= today)
        .slice(0, 7),
    [moods, today],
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

  return (
    <div className="space-y-6">
      {/* Saudação */}
      <header className="animate-fade-up">
        <div className="flex items-center justify-between gap-3">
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
        <h1 className="font-display mt-1 text-[2.1rem] leading-[1.05] md:text-5xl">
          {greeting()}
          {name ? `, ${name}` : ""}!
        </h1>
        <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
          {overview.dayOfCycle && !discreet ? (
            <>
              Você está no{" "}
              <span className="rounded-full bg-accent px-2 py-0.5 font-bold text-accent-foreground">
                dia {overview.dayOfCycle}
              </span>{" "}
              do ciclo
              {phase ? (
                <>
                  , na{" "}
                  <span
                    className="rounded-full px-2 py-0.5 font-bold"
                    style={{ background: phase.soft, color: phase.color }}
                  >
                    fase {phase.label.toLowerCase()}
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
      </header>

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

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        {/* Personagem principal */}
        <section
          aria-labelledby="hero-title"
          className="grain relative mt-10 overflow-visible rounded-[2.25rem] p-6 pt-24 text-white shadow-[var(--shadow-lift)] animate-scale-in md:pt-28"
          style={{
            background: `radial-gradient(120% 100% at 85% 0%, color-mix(in oklab, ${hero.spec.color} 55%, white) 0%, transparent 55%), linear-gradient(150deg, color-mix(in oklab, ${hero.spec.color} 80%, white) 0%, ${hero.spec.color} 55%, color-mix(in oklab, ${hero.spec.color} 75%, #6e0f2c) 100%)`,
          }}
        >
          <div
            key={hero.spec.id}
            className="bloomie-pop absolute -top-14 right-4 md:-top-16 md:right-8"
          >
            <Bloomie
              character={hero.spec}
              size={170}
              float
              glow
              interactive
              label={`Personagem do momento: ${hero.spec.name}`}
            />
          </div>
          <div className="relative z-10 max-w-[62%] sm:max-w-[70%]">
            <p className="text-xs font-bold tracking-wide text-white/85 uppercase">
              {hero.source === "mood"
                ? "Hoje você está"
                : hero.source === "phase"
                  ? "Seu momento do ciclo"
                  : "Olá!"}
            </p>
            <h2 id="hero-title" className="font-display mt-1 text-3xl leading-tight">
              {hero.source === "welcome" ? "Vamos começar?" : hero.spec.name}
            </h2>
            <p className="mt-1 text-sm text-white/90">
              {hero.source === "welcome" ? message.body : hero.spec.feeling}
            </p>
          </div>
          <div className="relative z-10 mt-5 flex flex-wrap gap-2">
            <Link
              to="/app/humor"
              className="press inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-extrabold text-[#9b1c35] shadow-[var(--shadow-soft)]"
            >
              Como você está?
            </Link>
            <button
              type="button"
              onClick={() => openLog(today)}
              className="press inline-flex min-h-11 items-center gap-2 rounded-full bg-white/20 px-4 text-sm font-bold backdrop-blur hover:bg-white/30"
            >
              Registrar o dia <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* Ciclo */}
        <section
          aria-labelledby="ring-title"
          className="bloom-card blush-gradient relative overflow-hidden p-5 lg:mt-10"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 id="ring-title" className="font-display text-lg">
                Seu ciclo
              </h2>
              <p className="text-xs text-muted-foreground">
                Estimativas a partir dos seus registros
              </p>
            </div>
            <Link to="/app/calendario" className="text-xs font-bold text-primary">
              Calendário
            </Link>
          </div>
          <div className="mt-2 grid items-center gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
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
              className="max-w-[250px]"
            >
              <p className="text-[11px] font-bold text-muted-foreground">
                Hoje, {formatShort(today)}
              </p>
              <p className="font-display mt-0.5 text-lg leading-tight text-balance">{headline}</p>
            </CycleRing>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-1">
              {!discreet ? (
                <>
                  <div className="rounded-2xl bg-card/80 p-3">
                    <p className="eyebrow">Próxima</p>
                    <p className="font-display text-lg">
                      {overview.nextPeriod ? formatShort(overview.nextPeriod.date) : "—"}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {overview.nextPeriod && days !== null
                        ? `${relativeDaysLabel(days)} · estimativa`
                        : "sem dados"}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-card/80 p-3">
                    <p className="eyebrow">Ciclo médio</p>
                    <p className="font-display text-lg">{overview.cycleLength.value} dias</p>
                    <p className="text-[11px] text-muted-foreground">
                      {overview.cycleLength.isFallback
                        ? "referência"
                        : `${overview.cycleLength.sampleSize} ciclos`}
                    </p>
                  </div>
                </>
              ) : null}
            </div>
          </div>
          {overview.lastPeriodStart === null ? (
            <button
              type="button"
              onClick={() => openLog(today, "flow")}
              className="press mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-primary font-bold text-primary-foreground"
            >
              <Droplet className="size-4" aria-hidden="true" /> Registrar menstruação
            </button>
          ) : null}
        </section>
      </div>

      {/* Cards de bem-estar */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 stagger">
        <Link
          to="/app/humor"
          className="pink-gradient grain press relative col-span-2 flex min-h-44 flex-col overflow-hidden rounded-[2rem] p-5 text-white shadow-[var(--shadow-soft)] lg:col-span-2"
        >
          <p className="relative z-10 text-xs font-bold tracking-wide uppercase opacity-90">
            Humor
          </p>
          <h2 className="font-display relative z-10 text-xl">Sua semana</h2>
          {recentMoods.length ? (
            <ul
              className="relative z-10 mt-auto flex flex-wrap gap-2 pt-3"
              aria-label="Humores dos últimos 7 dias"
            >
              {recentMoods.map((m, i) => (
                <li
                  key={m.log_date}
                  className="flex flex-col items-center rounded-2xl bg-white/20 px-1.5 pt-1.5 pb-1 backdrop-blur"
                >
                  <MoodShape mood={m.moods[0]!} size={36} delay={i * 0.4} />
                  <span className="text-[10px] font-bold">
                    {formatShort(m.log_date).split(" ")[0]}
                  </span>
                  <span className="sr-only">{moodLabel(m.moods[0]!)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="relative z-10 mt-auto max-w-[70%] pt-3 text-sm text-white/90">
              Nenhum humor nos últimos 7 dias. Toque para escolher seu Bloomie de hoje.
            </p>
          )}
          {!recentMoods.length ? (
            <Bloomie
              character="sensitive"
              size={92}
              float
              className="absolute right-3 bottom-2 opacity-95"
            />
          ) : null}
        </Link>

        <Link
          to="/app/respirar"
          className="coral-gradient grain press relative flex min-h-52 flex-col overflow-hidden rounded-[2rem] p-4 text-white shadow-[var(--shadow-soft)]"
        >
          <p className="relative z-10 text-xs font-bold tracking-wide uppercase opacity-90">
            Respiração
          </p>
          <h2 className="font-display relative z-10 text-lg leading-tight">Um respiro para você</h2>
          <Bloomie
            character={WELLBEING_BLOOMIES.breath}
            size={84}
            float
            className="mx-auto mt-auto"
          />
          <span className="relative z-10 mt-2 flex items-center justify-between text-xs font-bold">
            {sessions.weekCount ? `${sessions.weekCount} na semana` : "3 minutos"}
            <span
              className="flex size-9 items-center justify-center rounded-full bg-white text-[#e83d52]"
              aria-hidden="true"
            >
              <Play className="size-4 fill-current" />
            </span>
          </span>
        </Link>

        <Link
          to="/app/sono"
          className="wine-gradient press relative flex min-h-52 flex-col overflow-hidden rounded-[2rem] p-4 text-white shadow-[var(--shadow-soft)]"
        >
          <p className="text-xs font-bold tracking-wide uppercase opacity-80">Sono</p>
          <p className="font-display text-2xl">
            {lastNight?.hours != null
              ? hoursLabel(lastNight.hours)
              : sleep.avgHours !== null
                ? hoursLabel(sleep.avgHours)
                : "—"}
          </p>
          <p className="text-[11px] text-white/75">
            {lastNight?.hours != null
              ? "esta noite"
              : sleep.avgHours !== null
                ? "média da semana"
                : "anote sua noite"}
          </p>
          <div className="mt-auto flex h-14 items-end gap-1" aria-hidden="true">
            {Array.from({ length: 7 }, (_, i) => {
              const date = addDays(today, i - 6);
              const h = nights.find((x) => x.date === date)?.hours ?? 0;
              return (
                <span
                  key={date}
                  className="flex-1 rounded-full bg-white/80"
                  style={{ height: h ? Math.max(8, (h / 10) * 56) : 6, opacity: h ? 0.9 : 0.25 }}
                />
              );
            })}
          </div>
          <Bloomie character="sleep" size={46} className="absolute top-3 right-3" />
        </Link>
      </div>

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
            <div className="relative size-12" aria-hidden="true">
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
              <span className="absolute inset-0 flex items-center justify-center text-[11px] font-extrabold">
                {routine.pct}%
              </span>
            </div>
          </div>
          <ul className="mt-4 space-y-2">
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
                    className={cn(
                      "press flex min-h-14 w-full items-center gap-3 rounded-2xl border px-3 text-left transition-colors",
                      done
                        ? "border-transparent bg-accent"
                        : "border-border bg-card hover:bg-secondary",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-7 shrink-0 items-center justify-center rounded-full border-2 transition-all",
                        done ? "border-primary bg-primary text-white" : "border-border",
                      )}
                    >
                      {done ? (
                        <Check
                          className="size-4 animate-scale-in"
                          strokeWidth={3}
                          aria-hidden="true"
                        />
                      ) : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className={cn("block text-sm font-bold", done && "text-accent-foreground")}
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

        <div className="space-y-5">
          {/* Registro rápido */}
          <section aria-labelledby="quick-title" className="bloom-card p-5">
            <h2 id="quick-title" className="font-display text-lg">
              Registro rápido
            </h2>
            <ul className="mt-3 grid grid-cols-3 gap-2">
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
                  <li key={q.id}>
                    <button
                      type="button"
                      onClick={() => openLog(today, q.id)}
                      aria-label={`${q.label}: ${filled ? "registrado hoje" : "registrar"}`}
                      className={cn(
                        "press flex min-h-16 w-full flex-col items-center justify-center gap-1 rounded-2xl text-xs font-bold transition-colors",
                        filled
                          ? "bg-primary text-primary-foreground"
                          : "bg-secondary hover:bg-accent",
                      )}
                    >
                      <q.icon className="size-5" aria-hidden="true" />
                      {q.label}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Sintomas + insight */}
          <section aria-labelledby="symptoms-title" className="bloom-card p-5">
            <div className="flex items-center justify-between">
              <h2 id="symptoms-title" className="font-display text-lg">
                Sintomas mais frequentes
              </h2>
              <span className="text-xs text-muted-foreground">90 dias</span>
            </div>
            {topSymptoms.length ? (
              <ul className="mt-3 space-y-2.5">
                {topSymptoms.map((s) => (
                  <li key={s.value}>
                    <div className="flex justify-between text-sm">
                      <span className="font-semibold">{s.label}</span>
                      <span className="text-muted-foreground tabular-nums">{s.count}×</span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className="coral-gradient h-full rounded-full transition-[width] duration-700"
                        style={{ width: `${(s.count / topSymptoms[0]!.count) * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">
                Seus sintomas aparecerão aqui conforme você registrar.
              </p>
            )}
            <div className="mt-4 rounded-2xl bg-secondary p-3">
              <p className="text-xs font-bold text-primary">Insight pessoal</p>
              {insight ? (
                <>
                  <p className="mt-0.5 text-sm font-bold">{insight.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {insight.body} Baseado em {insight.basedOn}; descritivo, não é diagnóstico.
                  </p>
                </>
              ) : (
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Registre pelo menos dois ciclos para ver padrões dos seus dados.
                </p>
              )}
              <Link
                to="/app/analise"
                className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-primary"
              >
                Ver análise <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          </section>
        </div>
      </div>

      <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
        Previsões são estimativas calculadas a partir dos seus registros. O Bloom não é método
        contraceptivo nem ferramenta de diagnóstico.
      </p>
    </div>
  );
}
