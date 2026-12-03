/**
 * Bloomies — os personagens do Bloom.
 *
 * Cada humor e cada fase do ciclo tem um personagem próprio: cor (sempre na
 * família vermelho → rosa), formato do corpo, olhos, boca e pequenos detalhes.
 * Este módulo é puro (sem React): define os personagens e decide qual deles
 * representa um dia ou o estado atual, sempre a partir de dados reais.
 */
import type { CycleOverview, CyclePhase } from "./cycle";
import { moodValence } from "./catalog";

export type BloomieShape = "round" | "flower" | "cloud" | "burst" | "heart" | "drop";
export type BloomieEyes =
  "round" | "happy" | "closed" | "half" | "star" | "wide" | "droopy" | "heart" | "dots";
export type BloomieMouth = "smile" | "grin" | "flat" | "frown" | "wavy" | "o" | "small";
export type BloomieBrows = "none" | "angry" | "worried" | "raised";
export type BloomieExtra = "blush" | "tear" | "sweat" | "zzz" | "sparkle" | "drop" | "moon";

export interface BloomieSpec {
  id: string;
  name: string;
  /** Frase curta que descreve o sentimento — usada em rótulos e feedback. */
  feeling: string;
  color: string;
  shape: BloomieShape;
  eyes: BloomieEyes;
  mouth: BloomieMouth;
  brows: BloomieBrows;
  extras: BloomieExtra[];
}

/** Paleta de marca: vermelho intenso → rosa blush. */
export const BLOOM_PALETTE = {
  red: "#E83D52",
  coral: "#F15B65",
  coralSoft: "#FF858C",
  pink: "#F47BA8",
  pastel: "#F8B5CC",
  blush: "#FCE0E8",
  white: "#FFFAFB",
  ink: "#252124",
} as const;

export const MOOD_BLOOMIES: Record<string, BloomieSpec> = {
  happy: {
    id: "happy",
    name: "Feliz",
    feeling: "Leve e sorridente",
    color: "#F47BA8",
    shape: "flower",
    eyes: "happy",
    mouth: "grin",
    brows: "none",
    extras: ["blush"],
  },
  calm: {
    id: "calm",
    name: "Tranquila",
    feeling: "Em paz, sem pressa",
    color: "#F8A9C3",
    shape: "round",
    eyes: "closed",
    mouth: "smile",
    brows: "none",
    extras: ["blush"],
  },
  loving: {
    id: "loving",
    name: "Amorosa",
    feeling: "Coração quentinho",
    color: "#F15B65",
    shape: "heart",
    eyes: "heart",
    mouth: "smile",
    brows: "none",
    extras: ["blush"],
  },
  excited: {
    id: "excited",
    name: "Animada",
    feeling: "Cheia de expectativa",
    color: "#FF858C",
    shape: "burst",
    eyes: "star",
    mouth: "grin",
    brows: "raised",
    extras: ["sparkle"],
  },
  energized: {
    id: "energized",
    name: "Energizada",
    feeling: "Com pique para tudo",
    color: "#E83D52",
    shape: "burst",
    eyes: "wide",
    mouth: "grin",
    brows: "raised",
    extras: [],
  },
  neutral: {
    id: "neutral",
    name: "Neutra",
    feeling: "Nem lá, nem cá",
    color: "#EFB3C6",
    shape: "round",
    eyes: "dots",
    mouth: "flat",
    brows: "none",
    extras: [],
  },
  anxious: {
    id: "anxious",
    name: "Ansiosa",
    feeling: "Pensamentos acelerados",
    color: "#FF7F7A",
    shape: "cloud",
    eyes: "wide",
    mouth: "wavy",
    brows: "worried",
    extras: ["sweat"],
  },
  sad: {
    id: "sad",
    name: "Triste",
    feeling: "Um pouco pra baixo",
    color: "#C98BB0",
    shape: "drop",
    eyes: "droopy",
    mouth: "frown",
    brows: "worried",
    extras: ["tear"],
  },
  irritated: {
    id: "irritated",
    name: "Irritada",
    feeling: "Pavio curto hoje",
    color: "#D9283F",
    shape: "burst",
    eyes: "round",
    mouth: "frown",
    brows: "angry",
    extras: [],
  },
  sensitive: {
    id: "sensitive",
    name: "Sensível",
    feeling: "À flor da pele",
    color: "#F59AB8",
    shape: "flower",
    eyes: "droopy",
    mouth: "small",
    brows: "worried",
    extras: ["blush"],
  },
  tired: {
    id: "tired",
    name: "Cansada",
    feeling: "Precisando descansar",
    color: "#E7A9C0",
    shape: "cloud",
    eyes: "half",
    mouth: "o",
    brows: "none",
    extras: ["zzz"],
  },
};

export const PHASE_BLOOMIES: Record<CyclePhase, BloomieSpec> = {
  menstrual: {
    id: "phase-menstrual",
    name: "Menstruação",
    feeling: "Hora de se cuidar com carinho",
    color: "#E83D52",
    shape: "drop",
    eyes: "closed",
    mouth: "small",
    brows: "none",
    extras: ["drop", "blush"],
  },
  follicular: {
    id: "phase-follicular",
    name: "Fase folicular",
    feeling: "Energia voltando aos poucos",
    color: "#FF858C",
    shape: "round",
    eyes: "round",
    mouth: "smile",
    brows: "none",
    extras: [],
  },
  ovulatory: {
    id: "phase-ovulatory",
    name: "Ovulação (estimada)",
    feeling: "Janela fértil estimada",
    color: "#F47BA8",
    shape: "flower",
    eyes: "star",
    mouth: "smile",
    brows: "none",
    extras: ["sparkle"],
  },
  luteal: {
    id: "phase-luteal",
    name: "Fase lútea",
    feeling: "Ritmo mais calmo",
    color: "#C2668F",
    shape: "cloud",
    eyes: "half",
    mouth: "small",
    brows: "none",
    extras: [],
  },
};

/** Personagens extras para as telas de bem-estar. */
export const WELLBEING_BLOOMIES = {
  breath: {
    id: "breath",
    name: "Respira",
    feeling: "Inspire e expire comigo",
    color: "#F47BA8",
    shape: "cloud",
    eyes: "closed",
    mouth: "small",
    brows: "none",
    extras: ["blush"],
  },
  sleep: {
    id: "sleep",
    name: "Soninho",
    feeling: "Boa noite",
    color: "#B5547F",
    shape: "round",
    eyes: "half",
    mouth: "o",
    brows: "none",
    extras: ["zzz", "moon"],
  },
  meditation: {
    id: "meditation",
    name: "Calmaria",
    feeling: "Presente no agora",
    color: "#F8A9C3",
    shape: "flower",
    eyes: "closed",
    mouth: "smile",
    brows: "none",
    extras: ["sparkle"],
  },
  hello: {
    id: "hello",
    name: "Bloomie",
    feeling: "Olá!",
    color: "#F15B65",
    shape: "flower",
    eyes: "wide",
    mouth: "grin",
    brows: "raised",
    extras: ["blush"],
  },
} satisfies Record<string, BloomieSpec>;

export const ALL_BLOOMIES: BloomieSpec[] = [
  ...Object.values(MOOD_BLOOMIES),
  ...Object.values(PHASE_BLOOMIES),
  ...Object.values(WELLBEING_BLOOMIES),
];

export function bloomieById(id: string): BloomieSpec {
  return ALL_BLOOMIES.find((b) => b.id === id) ?? MOOD_BLOOMIES["neutral"]!;
}

export function bloomieForMood(mood: string): BloomieSpec | null {
  return MOOD_BLOOMIES[mood] ?? null;
}

export function bloomieForPhase(phase: CyclePhase): BloomieSpec {
  return PHASE_BLOOMIES[phase];
}

/* ------------------------------------------------------------------ */
/* Qual personagem representa um dia                                   */
/* ------------------------------------------------------------------ */

export interface DayFacts {
  moods: readonly string[];
  recorded: boolean;
  predicted: boolean;
  ovulation: boolean;
  fertile: boolean;
  phase: CyclePhase | null;
}

export type DayBloomieKind =
  "mood" | "recorded" | "predicted" | "ovulation" | "fertile" | "phase" | "none";

/**
 * Prioridade: o que a usuária registrou vem antes de qualquer estimativa.
 * 1. humor registrado; 2. menstruação registrada; 3. estimativas (menstruação,
 * ovulação, janela fértil); 4. fase estimada; 5. nada.
 */
export function dayBloomie(facts: DayFacts): {
  spec: BloomieSpec | null;
  kind: DayBloomieKind;
  estimated: boolean;
} {
  const firstMood = facts.moods.find((m) => MOOD_BLOOMIES[m]);
  if (firstMood) return { spec: MOOD_BLOOMIES[firstMood]!, kind: "mood", estimated: false };
  if (facts.recorded) return { spec: PHASE_BLOOMIES.menstrual, kind: "recorded", estimated: false };
  if (facts.predicted)
    return { spec: PHASE_BLOOMIES.menstrual, kind: "predicted", estimated: true };
  if (facts.ovulation)
    return { spec: PHASE_BLOOMIES.ovulatory, kind: "ovulation", estimated: true };
  if (facts.fertile) return { spec: PHASE_BLOOMIES.ovulatory, kind: "fertile", estimated: true };
  if (facts.phase) return { spec: PHASE_BLOOMIES[facts.phase], kind: "phase", estimated: true };
  return { spec: null, kind: "none", estimated: false };
}

/** Personagem principal da Home: humor de hoje > fase atual > personagem de boas-vindas. */
export function currentBloomie(
  todayMoods: readonly string[],
  overview: CycleOverview,
): {
  spec: BloomieSpec;
  source: "mood" | "phase" | "welcome";
} {
  const mood = todayMoods.find((m) => MOOD_BLOOMIES[m]);
  if (mood) return { spec: MOOD_BLOOMIES[mood]!, source: "mood" };
  if (overview.phase) return { spec: PHASE_BLOOMIES[overview.phase], source: "phase" };
  return { spec: WELLBEING_BLOOMIES.hello, source: "welcome" };
}

/* ------------------------------------------------------------------ */
/* Resumo emocional de um período                                      */
/* ------------------------------------------------------------------ */

export interface MoodPeriodSummary {
  daysLogged: number;
  dominant: string | null;
  dominantCount: number;
  /** % de dias registrados cuja valência média é ≥ 0 ("dias leves"). */
  lightDaysPct: number | null;
  /** % de dias consecutivos registrados em que a valência variou no máximo 1 ponto. */
  stabilityPct: number | null;
}

export function moodPeriodSummary(
  logs: readonly { log_date: string; moods: readonly string[] }[],
): MoodPeriodSummary {
  const valid = [...logs]
    .filter((l) => l.moods.some((m) => moodValence(m) !== null))
    .sort((a, b) => a.log_date.localeCompare(b.log_date));
  const counts = new Map<string, number>();
  for (const l of valid)
    for (const m of l.moods) if (MOOD_BLOOMIES[m]) counts.set(m, (counts.get(m) ?? 0) + 1);
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const valences = valid.map((l) => {
    const v = l.moods.map(moodValence).filter((x): x is number => x !== null);
    return v.reduce((s, x) => s + x, 0) / v.length;
  });
  let stable = 0;
  for (let i = 1; i < valences.length; i += 1)
    if (Math.abs(valences[i]! - valences[i - 1]!) <= 1) stable += 1;
  return {
    daysLogged: valid.length,
    dominant: ranked[0]?.[0] ?? null,
    dominantCount: ranked[0]?.[1] ?? 0,
    lightDaysPct: valences.length
      ? Math.round((valences.filter((v) => v >= 0).length / valences.length) * 100)
      : null,
    stabilityPct: valences.length >= 2 ? Math.round((stable / (valences.length - 1)) * 100) : null,
  };
}
