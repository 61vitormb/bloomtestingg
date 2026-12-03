import { describe, expect, it } from "vitest";
import {
  BREATH_MAX_SCALE,
  BREATH_MIN_SCALE,
  BREATH_PATTERNS,
  DEFAULT_ROUTINE,
  breathStateAt,
  cycleSeconds,
  cyclesForMinutes,
  formatClock,
  hoursLabel,
  meditationPrompt,
  routineProgress,
  sessionStats,
  sleepMoodFor,
  sleepNights,
  sleepSummary,
} from "@/domain/wellbeing";
import { normalizeWellbeing } from "@/lib/wellbeing-store";

const coerente = BREATH_PATTERNS.find((p) => p.id === "coerente")!;
const box = BREATH_PATTERNS.find((p) => p.id === "caixa")!;
const p478 = BREATH_PATTERNS.find((p) => p.id === "478")!;

describe("respiração guiada", () => {
  it("[UT-WB-01] duração do ciclo de cada técnica", () => {
    expect(cycleSeconds(coerente)).toBe(10);
    expect(cycleSeconds(box)).toBe(16);
    expect(cycleSeconds(p478)).toBe(19);
  });
  it("[UT-WB-02] etapas na ordem certa com contagem regressiva", () => {
    expect(breathStateAt(p478, 0, 2)).toMatchObject({ step: "inspire", remaining: 4, cycle: 1 });
    expect(breathStateAt(p478, 4, 2)).toMatchObject({ step: "segure", remaining: 7 });
    expect(breathStateAt(p478, 11.5, 2)).toMatchObject({ step: "expire", remaining: 8 });
    expect(breathStateAt(p478, 19, 2)).toMatchObject({ step: "inspire", cycle: 2 });
  });
  it("[UT-WB-03] o personagem enche ao inspirar, fica cheio ao segurar e esvazia ao expirar", () => {
    expect(breathStateAt(box, 0, 1).scale).toBeCloseTo(BREATH_MIN_SCALE);
    expect(breathStateAt(box, 3.99, 1).scale).toBeGreaterThan(1.1);
    expect(breathStateAt(box, 6, 1).scale).toBe(BREATH_MAX_SCALE);
    expect(breathStateAt(box, 10, 1).scale).toBeCloseTo((BREATH_MAX_SCALE + BREATH_MIN_SCALE) / 2);
    expect(breathStateAt(box, 14, 1).scale).toBe(BREATH_MIN_SCALE);
  });
  it("[UT-WB-04] termina exatamente no fim dos ciclos; tempo negativo é tratado como zero", () => {
    expect(breathStateAt(coerente, 29.9, 3).done).toBe(false);
    expect(breathStateAt(coerente, 30, 3)).toMatchObject({ done: true, remaining: 0 });
    expect(breathStateAt(coerente, -5, 3)).toMatchObject({ step: "inspire", cycle: 1 });
  });
  it("[UT-WB-05] ciclos para a duração escolhida (mínimo 1)", () => {
    expect(cyclesForMinutes(coerente, 3)).toBe(18);
    expect(cyclesForMinutes(p478, 3)).toBe(9);
    expect(cyclesForMinutes(p478, 0)).toBe(1);
  });
});

describe("meditação e relógio", () => {
  it("[UT-WB-06] frases guiadas mudam ao longo do tempo e há mensagem final", () => {
    expect(meditationPrompt(0, 180)).toBe("Perceba o ar entrando e saindo.");
    expect(meditationPrompt(179, 180)).toBe("Fique aqui, só por este momento.");
    expect(meditationPrompt(180, 180)).toContain("Pronto");
  });
  it.each([
    [0, "0:00"],
    [5, "0:05"],
    [59.2, "1:00"],
    [180, "3:00"],
    [-3, "0:00"],
  ])("[UT-WB-07] formatClock(%s) = %s", (s, out) => {
    expect(formatClock(s)).toBe(out);
  });
});

describe("rotina de autocuidado", () => {
  it("[UT-WB-08] itens automáticos são marcados pelos dados reais do dia", () => {
    const r = routineProgress(DEFAULT_ROUTINE, new Set(), {
      logged: true,
      breath: false,
      sleep: true,
    });
    expect([...r.done].sort()).toEqual(["log", "sleep"]);
    expect(r.pct).toBe(40);
  });
  it("[UT-WB-09] marcações manuais somam ao progresso e lista vazia não divide por zero", () => {
    const r = routineProgress(DEFAULT_ROUTINE, new Set(["water", "move"]), {
      logged: false,
      breath: true,
      sleep: false,
    });
    expect(r.count).toBe(3);
    expect(routineProgress([], new Set(), { logged: false, breath: false, sleep: false }).pct).toBe(
      0,
    );
  });
  it("[UT-WB-10] sessões: semana, minutos e sequência de dias", () => {
    const s = sessionStats(
      [
        { kind: "breath", date: "2026-12-03", seconds: 180 },
        { kind: "meditation", date: "2026-12-02", seconds: 300 },
        { kind: "breath", date: "2026-11-20", seconds: 60 },
      ],
      "2026-12-03",
    );
    expect(s).toEqual({ total: 3, weekCount: 2, weekMinutes: 8, streak: 2 });
  });
  it("[UT-WB-11] armazenamento corrompido é normalizado sem quebrar", () => {
    const n = normalizeWellbeing({
      sessions: [
        { kind: "x", date: "2026-12-01", seconds: 1 },
        { kind: "breath", date: "ontem", seconds: 1 },
        { kind: "breath", date: "2026-12-01", seconds: 60 },
      ],
      routine: { "2026-12-01": ["water", 3], lixo: ["x"] },
    });
    expect(n.sessions).toEqual([{ kind: "breath", date: "2026-12-01", seconds: 60 }]);
    expect(n.routine).toEqual({ "2026-12-01": ["water"] });
    expect(normalizeWellbeing(null)).toEqual({ sessions: [], routine: {} });
  });
});

describe("sono", () => {
  const logs = [
    { log_date: "2026-12-01", symptoms: ["m:sleep_hours:5.5", "m:sleep_quality:2"] },
    { log_date: "2026-12-02", symptoms: ["m:sleep_hours:8", "cramps"] },
    { log_date: "2026-12-03", symptoms: ["acne"] },
    { log_date: "2026-11-01", symptoms: ["m:sleep_hours:9"] },
  ];
  it("[UT-WB-12] noites vêm apenas de registros com dados de sono, no período", () => {
    expect(sleepNights(logs, "2026-11-20", "2026-12-03")).toEqual([
      { date: "2026-12-01", hours: 5.5, quality: 2 },
      { date: "2026-12-02", hours: 8, quality: null },
    ]);
  });
  it("[UT-WB-13] resumo: médias, noites curtas e melhor noite", () => {
    expect(sleepSummary(sleepNights(logs, "2026-11-20", "2026-12-03"))).toEqual({
      nights: 2,
      avgHours: 6.8,
      avgQuality: 2,
      shortNights: 1,
      bestHours: 8,
    });
    expect(sleepSummary([]).avgHours).toBeNull();
  });
  it("[UT-WB-14] personagem e rótulo de horas", () => {
    expect(sleepMoodFor(null)).toBe("sleep");
    expect(sleepMoodFor(1)).toBe("tired");
    expect(sleepMoodFor(5)).toBe("calm");
    expect(hoursLabel(7.5)).toBe("7h 30min");
    expect(hoursLabel(8)).toBe("8h");
    expect(hoursLabel(null)).toBe("—");
  });
});
