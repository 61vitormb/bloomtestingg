import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ChevronLeft, Quote } from "lucide-react";
import {
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Bloomie } from "@/components/bloom/Bloomie";
import { EmptyState, ErrorState, LoadingBloom, PageHeader } from "@/components/bloom/Feedback";
import { MoodShape } from "@/components/bloom/MoodShape";
import { INTENSITY_LABELS, moodLabel } from "@/domain/catalog";
import { addDays } from "@/domain/cycle";
import { MOOD_BLOOMIES, moodPeriodSummary } from "@/domain/bloomies";
import { moodSeries } from "@/domain/statistics";
import { useMoodLogs } from "@/hooks/useBloomData";
import { useDeviceSettings } from "@/lib/device-settings";
import { formatDayMonth, formatWeekdayLong, todayISO } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/app/estatisticas")({
  head: () => ({
    meta: [
      { title: "Insights de humor — Bloom" },
      {
        name: "description",
        content: "Quais humores você mais registrou, sua evolução e seu histórico emocional.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MoodStats,
});

const PERIODS = [7, 30, 90] as const;

function MoodStats() {
  const [days, setDays] = useState<(typeof PERIODS)[number]>(30);
  const logs = useMoodLogs();
  const device = useDeviceSettings();
  const today = todayISO();
  const from = addDays(today, -days + 1);
  const inRange = useMemo(
    () => (logs.data ?? []).filter((l) => l.log_date >= from && l.log_date <= today),
    [logs.data, from, today],
  );
  const rows = useMemo(() => {
    const counts = new Map<string, number>();
    inRange.forEach((l) => l.moods.forEach((m) => counts.set(m, (counts.get(m) ?? 0) + 1)));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [inRange]);
  const summary = useMemo(() => moodPeriodSummary(inRange), [inRange]);
  const series = useMemo(
    () => moodSeries(inRange).map((p) => ({ ...p, name: formatDayMonth(p.date) })),
    [inRange],
  );
  const timeline = useMemo(
    () =>
      [...inRange]
        .filter((l) => l.moods.length)
        .sort((a, b) => b.log_date.localeCompare(a.log_date))
        .slice(0, 20),
    [inRange],
  );
  const max = rows[0]?.[1] ?? 1;

  if (logs.isLoading) return <LoadingBloom className="min-h-[60vh]" />;
  if (logs.isError) return <ErrorState onRetry={() => void logs.refetch()} />;

  const top = rows[0] ? MOOD_BLOOMIES[rows[0][0]] : null;

  return (
    <div className="space-y-6">
      <Link
        to="/app/humor"
        className="flex w-fit items-center gap-1 py-1 text-sm font-bold text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="size-4" aria-hidden="true" /> Humor
      </Link>
      <PageHeader
        eyebrow="Insights de humor"
        title="Seu histórico emocional"
        description="Contagens e tendências dos humores que você registrou. Descritivo, nunca diagnóstico."
        character="calm"
        actions={
          <div
            role="radiogroup"
            aria-label="Período"
            className="inline-flex rounded-full bg-secondary p-1"
          >
            {PERIODS.map((p) => (
              <button
                key={p}
                type="button"
                role="radio"
                aria-checked={days === p}
                aria-pressed={days === p}
                onClick={() => setDays(p)}
                className={cn(
                  "min-h-9 rounded-full px-4 text-sm font-bold transition-all",
                  days === p ? "bg-card shadow-[var(--shadow-soft)]" : "text-muted-foreground",
                )}
              >
                {p} dias
              </button>
            ))}
          </div>
        }
      />

      {!rows.length ? (
        <div className="bloom-card">
          <EmptyState
            title="Nenhum humor neste período"
            description="Escolha seu Bloomie do dia em Humor e volte aqui para ver seus padrões."
            character="neutral"
          />
        </div>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-[1.2fr_1fr]">
            <section
              aria-labelledby="top-mood"
              className="pink-gradient grain relative min-h-44 overflow-hidden rounded-[2rem] p-5 text-white shadow-[var(--shadow-soft)]"
            >
              <p className="relative z-10 text-xs font-bold tracking-wide uppercase opacity-90">
                Mais registrado
              </p>
              <h2 id="top-mood" className="font-display relative z-10 text-3xl">
                {top?.name ?? moodLabel(rows[0]![0])}
              </h2>
              <p className="relative z-10 max-w-[58%] text-sm text-white/90">
                Em {rows[0]![1]} {rows[0]![1] === 1 ? "registro" : "registros"}, de {inRange.length}{" "}
                {inRange.length === 1 ? "dia" : "dias"} com humor nos últimos {days} dias.
              </p>
              {top ? (
                <Bloomie
                  character={top}
                  size={130}
                  float
                  glow
                  className="absolute -right-3 -bottom-4"
                />
              ) : null}
            </section>
            <div className="grid grid-cols-2 gap-3">
              <div className="bloom-card p-4">
                <p className="eyebrow">Dias leves</p>
                <p className="font-display mt-1 text-3xl">
                  {summary.lightDaysPct ?? "—"}
                  {summary.lightDaysPct !== null ? "%" : ""}
                </p>
                <p className="text-[11px] text-muted-foreground">humor médio ≥ neutro</p>
              </div>
              <div className="bloom-card p-4">
                <p className="eyebrow">Estabilidade</p>
                <p className="font-display mt-1 text-3xl">
                  {summary.stabilityPct ?? "—"}
                  {summary.stabilityPct !== null ? "%" : ""}
                </p>
                <p className="text-[11px] text-muted-foreground">sem grandes mudanças</p>
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <section aria-labelledby="ranking" className="bloom-card p-5">
              <h2 id="ranking" className="font-display text-lg">
                Quantas vezes cada humor
              </h2>
              <ul className="mt-4 space-y-3">
                {rows.map(([m, n], i) => (
                  <li key={m} className="flex items-center gap-3">
                    <MoodShape mood={m} size={38} delay={i * 0.3} />
                    <div className="min-w-0 flex-1">
                      <div className="flex justify-between text-sm">
                        <span className="font-bold">{moodLabel(m)}</span>
                        <span className="text-muted-foreground tabular-nums">{n}</span>
                      </div>
                      <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full transition-[width] duration-700"
                          style={{
                            width: `${(n / max) * 100}%`,
                            background: MOOD_BLOOMIES[m]?.color ?? "var(--primary)",
                          }}
                        />
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="evolution" className="bloom-card p-5">
              <h2 id="evolution" className="font-display text-lg">
                Evolução do humor
              </h2>
              <p className="mb-3 text-xs text-muted-foreground">
                De −2 (mais difícil) a +2 (mais leve), pela média dos humores do dia
              </p>
              {series.length >= 2 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={series} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                    <defs>
                      <linearGradient id="mood-evo" x1="0" x2="1">
                        <stop offset="0%" stopColor="#f47ba8" />
                        <stop offset="100%" stopColor="#e83d52" />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="name"
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                      stroke="var(--muted-foreground)"
                      minTickGap={16}
                    />
                    <YAxis
                      domain={[-2, 2]}
                      ticks={[-2, 0, 2]}
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                      stroke="var(--muted-foreground)"
                    />
                    <ReferenceLine y={0} stroke="var(--border)" />
                    <Tooltip
                      contentStyle={{
                        background: "var(--popover)",
                        border: "1px solid var(--border)",
                        borderRadius: 16,
                        fontSize: 12,
                      }}
                      formatter={(v) => [v, "Humor"]}
                    />
                    <Line
                      type="monotone"
                      dataKey="valence"
                      stroke="url(#mood-evo)"
                      strokeWidth={3.5}
                      dot={{ r: 4, fill: "var(--card)", stroke: "#e83d52", strokeWidth: 2 }}
                      isAnimationActive={!device.reduceMotion}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <p className="flex h-40 items-center justify-center rounded-2xl bg-secondary/60 text-sm text-muted-foreground">
                  Registre pelo menos 2 dias para ver a evolução.
                </p>
              )}
            </section>
          </div>

          <section aria-labelledby="moments">
            <h2 id="moments" className="font-display mb-3 text-xl">
              Momentos
            </h2>
            <ol className="relative space-y-4 border-l-2 border-dotted border-border pl-5 stagger">
              {timeline.map((log, i) => {
                const spec = MOOD_BLOOMIES[log.moods[0]!];
                return (
                  <li key={log.log_date} className="relative">
                    <span
                      className="absolute top-6 -left-[27px] size-3 rounded-full border-2 border-background"
                      style={{ background: spec?.color ?? "var(--border)" }}
                      aria-hidden="true"
                    />
                    <p className="mb-1.5 text-xs font-bold text-muted-foreground first-letter:uppercase">
                      {formatWeekdayLong(log.log_date)}
                    </p>
                    <article
                      className="flex gap-4 rounded-[1.75rem] p-4"
                      style={{
                        background: `color-mix(in oklab, ${spec?.color ?? "#f8b5cc"} 16%, var(--card))`,
                      }}
                    >
                      <MoodShape mood={log.moods[0]!} size={64} delay={i * 0.3} />
                      <div className="min-w-0">
                        <h3
                          className="font-display text-xl"
                          style={{
                            color: `color-mix(in oklab, ${spec?.color ?? "#e83d52"} 60%, #3a0b1c)`,
                          }}
                        >
                          {moodLabel(log.moods[0]!)}
                        </h3>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {log.moods.slice(1).map((m) => (
                            <span
                              key={m}
                              className="rounded-full bg-card/70 px-2 py-0.5 text-xs font-bold"
                            >
                              {moodLabel(m)}
                            </span>
                          ))}
                          {log.intensity ? (
                            <span className="rounded-full bg-card/70 px-2 py-0.5 text-xs font-bold">
                              {INTENSITY_LABELS[log.intensity]}
                            </span>
                          ) : null}
                        </div>
                        {log.notes ? (
                          <p className="mt-2 flex gap-1.5 text-sm text-muted-foreground">
                            <Quote className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                            {log.notes}
                          </p>
                        ) : null}
                      </div>
                    </article>
                  </li>
                );
              })}
            </ol>
          </section>
        </>
      )}
    </div>
  );
}
