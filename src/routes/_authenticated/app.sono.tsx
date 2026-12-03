import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { Bloomie } from "@/components/bloom/Bloomie";
import { ErrorState, LoadingBloom } from "@/components/bloom/Feedback";
import { addDays } from "@/domain/cycle";
import { decodeSymptoms, encodeSymptoms } from "@/domain/metrics";
import {
  SLEEP_QUALITY_LABEL,
  hoursLabel,
  sleepMoodFor,
  sleepNights,
  sleepSummary,
} from "@/domain/wellbeing";
import { useDailyLogs, useSaveDailyLog } from "@/hooks/useBloomData";
import { formatDayMonth, todayISO } from "@/lib/format";
import { playSound } from "@/lib/sound";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/app/sono")({
  head: () => ({
    meta: [
      { title: "Sono — Bloom" },
      {
        name: "description",
        content: "Registre suas noites e acompanhe horas e qualidade do sono.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SleepScreen,
});

const QUALITY_CHAR: Record<number, string> = {
  1: "tired",
  2: "tired",
  3: "neutral",
  4: "calm",
  5: "happy",
};

function Sky() {
  const stars = [
    [12, 18, 1.4],
    [28, 8, 1],
    [70, 14, 1.6],
    [86, 26, 1],
    [52, 6, 1.2],
    [92, 8, 0.8],
    [8, 40, 0.9],
    [40, 22, 0.7],
  ] as const;
  return (
    <svg
      viewBox="0 0 100 60"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 size-full"
      aria-hidden="true"
    >
      {stars.map(([x, y, r], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={r}
          fill="#ffd3e1"
          className="bloomie-twinkle"
          style={{ animationDelay: `${i * 0.4}s` }}
        />
      ))}
      <path d="M78 6 A7 7 0 1 0 85 15 A5.6 5.6 0 1 1 78 6Z" fill="#ffc7d8" opacity="0.9" />
      <ellipse cx="50" cy="66" rx="70" ry="16" fill="#4a1734" />
    </svg>
  );
}

function SleepScreen() {
  const today = todayISO();
  const dailyLogs = useDailyLogs();
  const save = useSaveDailyLog();
  const existing = dailyLogs.data?.find((l) => l.log_date === today) ?? null;
  const [quality, setQuality] = useState<number | null>(null);
  const [hours, setHours] = useState<number | null>(null);

  useEffect(() => {
    const m = decodeSymptoms(existing?.symptoms).metrics;
    setQuality(m.sleep_quality ?? null);
    setHours(m.sleep_hours ?? null);
  }, [existing]);

  const nights = useMemo(
    () => sleepNights(dailyLogs.data ?? [], addDays(today, -13), today),
    [dailyLogs.data, today],
  );
  const summary = sleepSummary(nights);

  if (dailyLogs.isLoading)
    return <LoadingBloom label="Ajeitando os travesseiros…" className="min-h-[60vh]" />;
  if (dailyLogs.isError) return <ErrorState onRetry={() => void dailyLogs.refetch()} />;

  async function handleSave() {
    const decoded = decodeSymptoms(existing?.symptoms);
    const metrics = { ...decoded.metrics };
    if (quality === null) delete metrics.sleep_quality;
    else metrics.sleep_quality = quality;
    if (hours === null) delete metrics.sleep_hours;
    else metrics.sleep_hours = hours;
    try {
      await save.mutateAsync({
        log_date: today,
        flow_intensity: existing?.flow_intensity ?? null,
        symptoms: encodeSymptoms({
          physical: decoded.physical,
          emotional: decoded.emotional,
          metrics,
        }),
        notes: existing?.notes ?? null,
      });
      playSound("complete");
      toast.success("Noite registrada. Bons sonhos!");
    } catch {
      /* erro já exibido */
    }
  }

  const character = (quality ? QUALITY_CHAR[quality] : undefined) ?? sleepMoodFor(null);
  const maxH = Math.max(10, ...nights.map((n) => n.hours ?? 0));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section
        aria-labelledby="sleep-title"
        className="wine-gradient relative overflow-hidden rounded-[2.5rem] px-6 pt-10 pb-7 text-center text-white shadow-[var(--shadow-lift)]"
      >
        <Sky />
        <div className="relative z-10">
          <p className="text-xs font-bold tracking-wide uppercase text-white/75">Sono</p>
          <div key={character} className="bloomie-pop mx-auto my-3 w-fit">
            <Bloomie
              character={character}
              size={160}
              float
              glow
              label={
                quality
                  ? `Noite ${(SLEEP_QUALITY_LABEL[quality] ?? "").toLowerCase()}`
                  : "Bloomie sonolento"
              }
            />
          </div>
          <h1 id="sleep-title" className="font-display text-3xl">
            Como foi sua noite?
          </h1>
          <p className="mt-1 text-sm text-white/80">
            Anote ao acordar. Fica salvo no registro de hoje.
          </p>
        </div>
      </section>

      <section aria-labelledby="sleep-log" className="bloom-card p-5">
        <h2 id="sleep-log" className="font-display text-lg">
          Registrar a noite
        </h2>
        <div
          role="radiogroup"
          aria-label="Qualidade do sono"
          className="mt-4 grid grid-cols-5 gap-2"
        >
          {[1, 2, 3, 4, 5].map((q) => (
            <button
              key={q}
              type="button"
              role="radio"
              aria-checked={quality === q}
              aria-label={`Qualidade: ${SLEEP_QUALITY_LABEL[q]}`}
              onClick={() => {
                playSound("tap");
                setQuality(quality === q ? null : q);
              }}
              className={cn(
                "press flex flex-col items-center gap-1 rounded-2xl border px-1 py-2 text-[11px] font-bold transition-all",
                quality === q
                  ? "border-transparent bg-accent shadow-[0_0_0_2px_var(--primary)]"
                  : "border-border bg-card hover:bg-secondary",
              )}
            >
              <Bloomie character={QUALITY_CHAR[q] ?? "neutral"} size={42} blink={false} />
              {SLEEP_QUALITY_LABEL[q]}
            </button>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-secondary/70 p-3">
          <span className="text-sm font-bold" id="hours-label">
            Horas dormidas
          </span>
          <div className="flex items-center gap-2" role="group" aria-labelledby="hours-label">
            <button
              type="button"
              aria-label="Menos meia hora"
              onClick={() => setHours(Math.max(0, (hours ?? 7.5) - 0.5))}
              className="press flex size-10 items-center justify-center rounded-full bg-card shadow-[var(--shadow-xs)]"
            >
              <Minus className="size-4" aria-hidden="true" />
            </button>
            <output
              aria-live="polite"
              className="font-display w-24 text-center text-xl tabular-nums"
            >
              {hoursLabel(hours)}
            </output>
            <button
              type="button"
              aria-label="Mais meia hora"
              onClick={() => setHours(Math.min(16, (hours ?? 7) + 0.5))}
              className="press flex size-10 items-center justify-center rounded-full bg-card shadow-[var(--shadow-xs)]"
            >
              <Plus className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={save.isPending || (quality === null && hours === null && !existing)}
          className="press mt-4 flex min-h-12 w-full items-center justify-center rounded-full bg-primary font-extrabold text-primary-foreground shadow-[var(--shadow-glow)] disabled:opacity-50"
        >
          {save.isPending ? "Salvando…" : "Salvar noite"}
        </button>
      </section>

      <section
        aria-labelledby="sleep-trend"
        className="wine-gradient rounded-[2rem] p-5 text-white shadow-[var(--shadow-soft)]"
      >
        <div className="flex items-end justify-between">
          <div>
            <h2 id="sleep-trend" className="font-display text-lg">
              Últimas 2 semanas
            </h2>
            <p className="text-xs text-white/70">
              {summary.nights
                ? `${summary.nights} ${summary.nights === 1 ? "noite registrada" : "noites registradas"}`
                : "Nenhuma noite registrada ainda"}
            </p>
          </div>
          <div className="text-right">
            <p className="font-display text-2xl">{hoursLabel(summary.avgHours)}</p>
            <p className="text-[11px] text-white/70">média por noite</p>
          </div>
        </div>
        <div
          className="mt-4 flex h-36 items-end gap-1.5"
          role="img"
          aria-label={`Horas de sono nos últimos 14 dias: ${nights.map((n) => `${formatDayMonth(n.date)} ${hoursLabel(n.hours)}`).join(", ") || "sem registros"}`}
        >
          {Array.from({ length: 14 }, (_, i) => {
            const date = addDays(today, i - 13);
            const n = nights.find((x) => x.date === date);
            const h = n?.hours ?? 0;
            return (
              <div key={date} className="flex flex-1 flex-col items-center justify-end gap-1">
                <div
                  className={cn(
                    "w-full rounded-full transition-[height] duration-700",
                    h ? "bg-gradient-to-t from-[#f47ba8] to-[#ffd3e1]" : "bg-white/15",
                  )}
                  style={{ height: h ? Math.max(10, (h / maxH) * 116) : 8 }}
                />
                <span className="text-[9px] text-white/60 tabular-nums">{date.slice(8)}</span>
              </div>
            );
          })}
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-white/10 p-2">
            <p className="font-display text-lg">
              {summary.avgQuality !== null ? `${summary.avgQuality}/5` : "—"}
            </p>
            <p className="text-[10px] text-white/70">qualidade média</p>
          </div>
          <div className="rounded-2xl bg-white/10 p-2">
            <p className="font-display text-lg">{hoursLabel(summary.bestHours)}</p>
            <p className="text-[10px] text-white/70">maior noite</p>
          </div>
          <div className="rounded-2xl bg-white/10 p-2">
            <p className="font-display text-lg">{summary.shortNights}</p>
            <p className="text-[10px] text-white/70">noites &lt; 6h</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="sleep-tips" className="bloom-card p-5">
        <h2 id="sleep-tips" className="font-display text-lg">
          Para uma noite mais tranquila
        </h2>
        <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
          <li>• Horários parecidos para deitar e acordar ajudam o corpo a criar ritmo.</li>
          <li>• Luz baixa e telas longe na última hora antes de dormir.</li>
          <li>• Na menstruação, calor no abdômen pode deixar o corpo mais confortável.</li>
          <li>
            • A respiração 4-7-8 em{" "}
            <Link to="/app/respirar" className="font-bold text-primary underline">
              Respirar
            </Link>{" "}
            é uma boa forma de desacelerar.
          </li>
        </ul>
        <p className="mt-3 text-[11px] text-muted-foreground">
          Dificuldade para dormir por várias semanas merece conversa com um profissional de saúde.
        </p>
      </section>
    </div>
  );
}
