/**
 * Bem-estar: respiração guiada, meditação, rotina de autocuidado e sono.
 * Funções puras (o tempo entra como parâmetro) para que o comportamento seja testável.
 * Conteúdo de bem-estar geral — não é tratamento nem orientação clínica.
 */
import { addDays } from "./cycle";
import { decodeSymptoms } from "./metrics";
import { round1, summarize } from "./statistics";

/* ------------------------------ respiração ------------------------------ */

export type BreathStep = "inspire" | "segure" | "expire" | "pausa";

export interface BreathPattern {
  id: string;
  name: string;
  description: string;
  steps: { step: BreathStep; seconds: number }[];
}

export const BREATH_PATTERNS: BreathPattern[] = [
  {
    id: "coerente",
    name: "Respiração coerente",
    description: "Inspire e expire no mesmo ritmo. Boa para começar.",
    steps: [
      { step: "inspire", seconds: 5 },
      { step: "expire", seconds: 5 },
    ],
  },
  {
    id: "caixa",
    name: "Respiração quadrada",
    description: "Quatro tempos iguais: inspire, segure, expire, pause.",
    steps: [
      { step: "inspire", seconds: 4 },
      { step: "segure", seconds: 4 },
      { step: "expire", seconds: 4 },
      { step: "pausa", seconds: 4 },
    ],
  },
  {
    id: "478",
    name: "4-7-8",
    description: "Expiração longa para desacelerar antes de dormir.",
    steps: [
      { step: "inspire", seconds: 4 },
      { step: "segure", seconds: 7 },
      { step: "expire", seconds: 8 },
    ],
  },
];

export const BREATH_STEP_LABEL: Record<BreathStep, string> = {
  inspire: "Inspire",
  segure: "Segure",
  expire: "Expire",
  pausa: "Pausa",
};

export function cycleSeconds(pattern: BreathPattern): number {
  return pattern.steps.reduce((s, x) => s + x.seconds, 0);
}

export interface BreathState {
  step: BreathStep;
  /** Segundos restantes da etapa atual (arredondado para cima). */
  remaining: number;
  /** Progresso da etapa (0–1). */
  progress: number;
  /** Ciclo atual, começando em 1. */
  cycle: number;
  /** Escala sugerida para o personagem (0,72 vazio → 1,12 cheio). */
  scale: number;
  done: boolean;
}

export const BREATH_MIN_SCALE = 0.72;
export const BREATH_MAX_SCALE = 1.12;

/** Estado da respiração após `elapsed` segundos, com `totalCycles` ciclos no total. */
export function breathStateAt(
  pattern: BreathPattern,
  elapsed: number,
  totalCycles: number,
): BreathState {
  const per = cycleSeconds(pattern);
  const total = per * totalCycles;
  const t = Math.max(0, elapsed);
  if (t >= total) {
    return {
      step: "pausa",
      remaining: 0,
      progress: 1,
      cycle: totalCycles,
      scale: BREATH_MIN_SCALE,
      done: true,
    };
  }
  const cycle = Math.floor(t / per) + 1;
  let within = t - (cycle - 1) * per;
  let scale = BREATH_MIN_SCALE;
  for (const { step, seconds } of pattern.steps) {
    if (within < seconds) {
      const progress = within / seconds;
      const range = BREATH_MAX_SCALE - BREATH_MIN_SCALE;
      if (step === "inspire") scale = BREATH_MIN_SCALE + range * easeInOut(progress);
      else if (step === "segure") scale = BREATH_MAX_SCALE;
      else if (step === "expire") scale = BREATH_MAX_SCALE - range * easeInOut(progress);
      else scale = BREATH_MIN_SCALE;
      return {
        step,
        remaining: Math.ceil(seconds - within - 1e-9),
        progress,
        cycle,
        scale,
        done: false,
      };
    }
    within -= seconds;
  }
  return { step: "pausa", remaining: 0, progress: 1, cycle, scale, done: false };
}

function easeInOut(x: number): number {
  return x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2;
}

/** Quantos ciclos cabem em `minutes` minutos (mínimo 1). */
export function cyclesForMinutes(pattern: BreathPattern, minutes: number): number {
  return Math.max(1, Math.round((minutes * 60) / cycleSeconds(pattern)));
}

/* ------------------------------ meditação ------------------------------ */

export const MEDITATION_MINUTES = [3, 5, 10] as const;

export const MEDITATION_PROMPTS = [
  "Perceba o ar entrando e saindo.",
  "Solte os ombros e a mandíbula.",
  "Se a mente se distrair, tudo bem. Volte para a respiração.",
  "Note como seu corpo está apoiado.",
  "Fique aqui, só por este momento.",
];

export function meditationPrompt(elapsed: number, totalSeconds: number): string {
  if (elapsed >= totalSeconds) return "Pronto. Que bom que você tirou esse tempo para você.";
  const slot = Math.max(1, Math.floor(totalSeconds / MEDITATION_PROMPTS.length));
  return MEDITATION_PROMPTS[Math.min(MEDITATION_PROMPTS.length - 1, Math.floor(elapsed / slot))]!;
}

export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/* ------------------------------ sessões ------------------------------ */

export interface WellbeingSession {
  kind: "breath" | "meditation";
  date: string;
  seconds: number;
}

export function sessionStats(sessions: readonly WellbeingSession[], todayISO: string) {
  const weekStart = addDays(todayISO, -6);
  const week = sessions.filter((s) => s.date >= weekStart && s.date <= todayISO);
  const days = new Set(sessions.map((s) => s.date));
  let streak = 0;
  let cursor = days.has(todayISO) ? todayISO : addDays(todayISO, -1);
  while (days.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return {
    total: sessions.length,
    weekCount: week.length,
    weekMinutes: Math.round(week.reduce((s, x) => s + x.seconds, 0) / 60),
    streak,
  };
}

/* ------------------------------ rotina ------------------------------ */

export interface RoutineItem {
  id: string;
  title: string;
  hint: string;
  /** Marcado automaticamente a partir dos dados reais do dia. */
  auto?: "logged" | "breath" | "sleep";
}

export const DEFAULT_ROUTINE: RoutineItem[] = [
  { id: "water", title: "Beber água", hint: "Uma garrafinha por perto ajuda" },
  {
    id: "breath",
    title: "Respirar por 3 minutos",
    hint: "Abra o exercício de respiração",
    auto: "breath",
  },
  { id: "log", title: "Registrar como estou", hint: "Humor, corpo ou diário", auto: "logged" },
  { id: "move", title: "Alongar ou caminhar", hint: "Movimento leve, no seu ritmo" },
  { id: "sleep", title: "Anotar a noite de sono", hint: "Horas e qualidade", auto: "sleep" },
];

export function routineProgress(
  items: readonly RoutineItem[],
  manualChecks: ReadonlySet<string>,
  facts: { logged: boolean; breath: boolean; sleep: boolean },
): { done: Set<string>; count: number; total: number; pct: number } {
  const done = new Set<string>();
  for (const item of items) {
    if (manualChecks.has(item.id) || (item.auto && facts[item.auto])) done.add(item.id);
  }
  return {
    done,
    count: done.size,
    total: items.length,
    pct: items.length ? Math.round((done.size / items.length) * 100) : 0,
  };
}

/* ------------------------------ sono ------------------------------ */

export interface SleepNight {
  date: string;
  hours: number | null;
  quality: number | null;
}

/** Noites registradas (o sono é anotado no dia em que a usuária acorda). */
export function sleepNights(
  logs: readonly { log_date: string; symptoms: string[] }[],
  fromISO: string,
  toISO: string,
): SleepNight[] {
  return logs
    .filter((l) => l.log_date >= fromISO && l.log_date <= toISO)
    .map((l) => {
      const m = decodeSymptoms(l.symptoms).metrics;
      return { date: l.log_date, hours: m.sleep_hours ?? null, quality: m.sleep_quality ?? null };
    })
    .filter((n) => n.hours !== null || n.quality !== null)
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function sleepSummary(nights: readonly SleepNight[]) {
  const hours = summarize(nights.map((n) => n.hours).filter((h): h is number => h !== null));
  const quality = summarize(nights.map((n) => n.quality).filter((q): q is number => q !== null));
  return {
    nights: nights.length,
    avgHours: hours.mean,
    avgQuality: quality.mean,
    shortNights: nights.filter((n) => n.hours !== null && n.hours < 6).length,
    bestHours: hours.max,
  };
}

/** Personagem do sono conforme a qualidade registrada (1–5). */
export function sleepMoodFor(quality: number | null): string {
  if (quality === null) return "sleep";
  if (quality <= 2) return "tired";
  if (quality === 3) return "neutral";
  return "calm";
}

export const SLEEP_QUALITY_LABEL = ["", "Péssima", "Ruim", "Regular", "Boa", "Ótima"] as const;

export function hoursLabel(h: number | null): string {
  if (h === null) return "—";
  const whole = Math.floor(h);
  const min = Math.round((h - whole) * 60);
  return min ? `${whole}h ${min}min` : `${whole}h`;
}

export { round1 };
