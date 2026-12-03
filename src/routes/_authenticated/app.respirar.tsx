import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Square } from "lucide-react";
import { Bloomie } from "@/components/bloom/Bloomie";
import { PageHeader } from "@/components/bloom/Feedback";
import { WELLBEING_BLOOMIES, MOOD_BLOOMIES } from "@/domain/bloomies";
import {
  BREATH_PATTERNS,
  BREATH_STEP_LABEL,
  MEDITATION_MINUTES,
  breathStateAt,
  cycleSeconds,
  cyclesForMinutes,
  formatClock,
  meditationPrompt,
  sessionStats,
} from "@/domain/wellbeing";
import { todayISO } from "@/lib/format";
import { playSound } from "@/lib/sound";
import { addSession, useWellbeing } from "@/lib/wellbeing-store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/app/respirar")({
  head: () => ({
    meta: [
      { title: "Respirar — Bloom" },
      { name: "description", content: "Respiração guiada e meditação com o seu Bloomie." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: BreathScreen,
});

type Mode = "breath" | "meditation";
type Status = "idle" | "running" | "paused" | "done";

/** Cronômetro com pausa, baseado em requestAnimationFrame. */
function useTimer(status: Status, onTick: (elapsed: number) => void) {
  const startRef = useRef<number | null>(null);
  const accRef = useRef(0);
  useEffect(() => {
    if (status !== "running") {
      if (startRef.current !== null)
        accRef.current += (performance.now() - startRef.current) / 1000;
      startRef.current = null;
      if (status === "idle") accRef.current = 0;
      return;
    }
    startRef.current = performance.now();
    let raf = 0;
    const loop = () => {
      onTick(accRef.current + (performance.now() - (startRef.current ?? performance.now())) / 1000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [status, onTick]);
  return useCallback(() => {
    accRef.current = 0;
    startRef.current = null;
  }, []);
}

function BreathScreen() {
  const today = todayISO();
  const wellbeing = useWellbeing();
  const stats = sessionStats(wellbeing.sessions, today);
  const [mode, setMode] = useState<Mode>("breath");
  const [patternId, setPatternId] = useState(BREATH_PATTERNS[0]!.id);
  const [minutes, setMinutes] = useState<number>(3);
  const [status, setStatus] = useState<Status>("idle");
  const [elapsed, setElapsed] = useState(0);
  const lastStep = useRef<string | null>(null);

  const pattern = BREATH_PATTERNS.find((p) => p.id === patternId)!;
  const cycles = cyclesForMinutes(pattern, minutes);
  const total = mode === "breath" ? cycles * cycleSeconds(pattern) : minutes * 60;

  const onTick = useCallback((t: number) => setElapsed(t), []);
  const resetTimer = useTimer(status, onTick);

  const breath = breathStateAt(pattern, elapsed, cycles);
  const finished = elapsed >= total && status === "running";

  useEffect(() => {
    if (!finished) return;
    setStatus("done");
    addSession({ kind: mode, date: today, seconds: Math.round(total) });
    playSound("milestone");
  }, [finished, mode, today, total]);

  // pequeno som a cada troca de etapa (só se os sons estiverem ligados)
  useEffect(() => {
    if (mode !== "breath" || status !== "running") return;
    if (lastStep.current !== breath.step) {
      if (lastStep.current !== null) playSound("tap");
      lastStep.current = breath.step;
    }
  }, [breath.step, mode, status]);

  function reset(next?: Partial<{ mode: Mode; patternId: string; minutes: number }>) {
    setStatus("idle");
    resetTimer();
    setElapsed(0);
    lastStep.current = null;
    if (next?.mode) setMode(next.mode);
    if (next?.patternId) setPatternId(next.patternId);
    if (next?.minutes) setMinutes(next.minutes);
  }

  const remaining = Math.max(0, total - elapsed);
  const scale =
    mode === "breath"
      ? status === "idle"
        ? 0.9
        : breath.scale
      : status === "running"
        ? 0.95 + 0.04 * Math.sin(elapsed * 0.9)
        : 0.95;
  const character =
    status === "done"
      ? MOOD_BLOOMIES["happy"]!
      : mode === "breath"
        ? WELLBEING_BLOOMIES.breath
        : WELLBEING_BLOOMIES.meditation;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow="Bem-estar"
        title="Respirar"
        description="Alguns minutos para desacelerar. Siga o ritmo do Bloomie."
        character="breath"
      />

      <div
        role="radiogroup"
        aria-label="Modo"
        className="mb-5 inline-flex rounded-full bg-secondary p-1"
      >
        {(
          [
            ["breath", "Respiração"],
            ["meditation", "Meditação"],
          ] as [Mode, string][]
        ).map(([m, l]) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={mode === m}
            onClick={() => reset({ mode: m })}
            className={cn(
              "min-h-10 rounded-full px-5 text-sm font-bold transition-all",
              mode === m ? "bg-card shadow-[var(--shadow-soft)]" : "text-muted-foreground",
            )}
          >
            {l}
          </button>
        ))}
      </div>

      <section
        aria-label="Exercício"
        className="coral-gradient grain relative overflow-hidden rounded-[2.5rem] px-6 pt-8 pb-6 text-center text-white shadow-[var(--shadow-lift)]"
      >
        <p
          className="relative z-10 text-sm font-bold tracking-wide uppercase opacity-90"
          aria-live="polite"
        >
          {status === "done"
            ? "Sessão concluída"
            : mode === "breath"
              ? status === "idle"
                ? pattern.name
                : BREATH_STEP_LABEL[breath.step]
              : status === "idle"
                ? `Meditação de ${minutes} min`
                : "Meditação"}
        </p>
        <p
          className="font-display relative z-10 mt-1 text-5xl tabular-nums"
          data-testid="breath-counter"
        >
          {status === "done"
            ? "Muito bem!"
            : mode === "breath" && status !== "idle"
              ? `${breath.remaining}s`
              : formatClock(remaining)}
        </p>

        <div className="relative z-10 mx-auto my-6 flex h-64 items-center justify-center">
          {/* anel de progresso */}
          <svg viewBox="0 0 200 200" className="absolute size-64 -rotate-90" aria-hidden="true">
            <circle
              cx="100"
              cy="100"
              r="94"
              fill="none"
              stroke="white"
              strokeOpacity="0.25"
              strokeWidth="5"
            />
            <circle
              cx="100"
              cy="100"
              r="94"
              fill="none"
              stroke="white"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={`${Math.min(1, elapsed / total) * 590.6} 590.6`}
            />
          </svg>
          <div
            style={{ transform: `scale(${scale})`, transition: "transform 120ms linear" }}
            data-testid="breath-bloomie"
            data-scale={scale.toFixed(2)}
          >
            <Bloomie
              key={character.id}
              character={character}
              size={190}
              glow
              blink={false}
              className={status === "done" ? "bloomie-pop" : undefined}
            />
          </div>
        </div>

        <p className="relative z-10 min-h-10 text-sm text-white/90">
          {status === "done"
            ? `Você completou ${mode === "breath" ? `${cycles} ciclos de respiração` : `${minutes} minutos de meditação`}.`
            : mode === "breath"
              ? status === "idle"
                ? pattern.description
                : `Ciclo ${breath.cycle} de ${cycles}`
              : meditationPrompt(elapsed, total)}
        </p>

        <div className="relative z-10 mt-4 flex items-center justify-center gap-4">
          <button
            type="button"
            aria-label="Recomeçar"
            onClick={() => reset()}
            disabled={status === "idle"}
            className="press flex size-12 items-center justify-center rounded-full bg-white/20 backdrop-blur disabled:opacity-40"
          >
            <RotateCcw className="size-5" aria-hidden="true" />
          </button>
          {status === "running" ? (
            <button
              type="button"
              aria-label="Pausar"
              onClick={() => setStatus("paused")}
              className="press flex size-16 items-center justify-center rounded-full bg-white text-[#e83d52] shadow-[var(--shadow-lift)]"
            >
              <Pause className="size-7 fill-current" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              aria-label={status === "paused" ? "Continuar" : "Começar"}
              onClick={() => {
                if (status === "done") reset();
                setStatus("running");
                playSound("toggle");
              }}
              className="press flex size-16 items-center justify-center rounded-full bg-white text-[#e83d52] shadow-[var(--shadow-lift)]"
            >
              <Play className="size-7 fill-current" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            aria-label="Encerrar"
            onClick={() => reset()}
            disabled={status === "idle"}
            className="press flex size-12 items-center justify-center rounded-full bg-white/20 backdrop-blur disabled:opacity-40"
          >
            <Square className="size-4 fill-current" aria-hidden="true" />
          </button>
        </div>
      </section>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {mode === "breath" ? (
          <section aria-labelledby="tech-title" className="bloom-card p-5 sm:col-span-2">
            <h2 id="tech-title" className="font-display text-lg">
              Técnica
            </h2>
            <div
              role="radiogroup"
              aria-label="Técnica de respiração"
              className="mt-3 grid gap-2 sm:grid-cols-3"
            >
              {BREATH_PATTERNS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={p.id === patternId}
                  disabled={status === "running"}
                  onClick={() => reset({ patternId: p.id })}
                  className={cn(
                    "press rounded-2xl border p-3 text-left transition-colors disabled:opacity-60",
                    p.id === patternId
                      ? "border-primary bg-accent"
                      : "border-border bg-card hover:bg-secondary",
                  )}
                >
                  <span className="block text-sm font-extrabold">{p.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {p.steps
                      .map((s) => `${BREATH_STEP_LABEL[s.step].toLowerCase()} ${s.seconds}s`)
                      .join(" · ")}
                  </span>
                </button>
              ))}
            </div>
          </section>
        ) : null}
        <section aria-labelledby="dur-title" className="bloom-card p-5">
          <h2 id="dur-title" className="font-display text-lg">
            Duração
          </h2>
          <div role="radiogroup" aria-label="Duração" className="mt-3 flex gap-2">
            {MEDITATION_MINUTES.map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={minutes === m}
                disabled={status === "running"}
                onClick={() => reset({ minutes: m })}
                className={cn(
                  "press min-h-11 flex-1 rounded-full border text-sm font-bold disabled:opacity-60",
                  minutes === m
                    ? "border-transparent bg-ink text-ink-foreground"
                    : "border-border bg-card",
                )}
              >
                {m} min
              </button>
            ))}
          </div>
        </section>
        <section aria-label="Sua prática" className="bloom-card flex items-center gap-4 p-5">
          <Bloomie character="meditation" size={64} float />
          <div>
            <p className="font-display text-2xl">
              {stats.weekCount} {stats.weekCount === 1 ? "sessão" : "sessões"}
            </p>
            <p className="text-xs text-muted-foreground">
              nos últimos 7 dias · {stats.weekMinutes} min
              {stats.streak > 1 ? ` · ${stats.streak} dias seguidos` : ""}
            </p>
          </div>
        </section>
      </div>
      <p className="mt-6 text-center text-[11px] text-muted-foreground">
        Se sentir tontura ou desconforto, volte a respirar normalmente. Exercícios de bem-estar não
        substituem acompanhamento profissional.
      </p>
    </div>
  );
}
