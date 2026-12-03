import { describe, expect, it } from "vitest";
import {
  ALL_BLOOMIES,
  BLOOM_PALETTE,
  MOOD_BLOOMIES,
  PHASE_BLOOMIES,
  bloomieById,
  bloomieForMood,
  currentBloomie,
  dayBloomie,
  moodPeriodSummary,
} from "@/domain/bloomies";
import { MOOD_OPTIONS } from "@/domain/catalog";
import { buildCycleOverview } from "@/domain/cycle";

const base = {
  moods: [],
  recorded: false,
  predicted: false,
  ovulation: false,
  fertile: false,
  phase: null,
};

function hue(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255,
    g = ((n >> 8) & 255) / 255,
    b = (n & 255) / 255;
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b),
    d = max - min;
  if (d === 0) return 0;
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  return h < 0 ? h + 360 : h;
}

describe("Bloomies — personagens", () => {
  it("[UT-BLM-01] todo humor do catálogo tem um personagem próprio, com nome igual ao rótulo", () => {
    for (const o of MOOD_OPTIONS) {
      expect(MOOD_BLOOMIES[o.value]?.name).toBe(o.label);
    }
  });

  it("[UT-BLM-02] humores do app publicado (Amorosa, Animada) continuam suportados", () => {
    expect(bloomieForMood("loving")?.name).toBe("Amorosa");
    expect(bloomieForMood("excited")?.name).toBe("Animada");
  });

  it("[UT-BLM-03] identidade visual: todas as cores na família vermelho → rosa", () => {
    for (const b of ALL_BLOOMIES) {
      const h = hue(b.color);
      expect(h >= 320 || h <= 15, `${b.id} ${b.color} hue ${h}`).toBe(true);
    }
    expect(BLOOM_PALETTE.red).toBe("#E83D52");
  });

  it("[UT-BLM-04] ids únicos e expressões diferentes entre humores", () => {
    expect(new Set(ALL_BLOOMIES.map((b) => b.id)).size).toBe(ALL_BLOOMIES.length);
    const faces = new Set(
      Object.values(MOOD_BLOOMIES).map((b) => `${b.eyes}-${b.mouth}-${b.brows}-${b.shape}`),
    );
    expect(faces.size).toBe(Object.keys(MOOD_BLOOMIES).length);
  });

  it("[UT-BLM-05] id desconhecido cai no personagem neutro", () => {
    expect(bloomieById("nao-existe").id).toBe("neutral");
    expect(bloomieForMood("nao-existe")).toBeNull();
  });
});

describe("Bloomie do dia — dados reais antes de estimativas", () => {
  it("[UT-BLM-06] humor registrado tem prioridade sobre a menstruação registrada", () => {
    expect(dayBloomie({ ...base, moods: ["sad"], recorded: true })).toMatchObject({
      kind: "mood",
      estimated: false,
    });
  });
  it("[UT-BLM-07] menstruação registrada é sólida; estimada é marcada como estimativa", () => {
    expect(dayBloomie({ ...base, recorded: true })).toMatchObject({
      kind: "recorded",
      estimated: false,
    });
    expect(dayBloomie({ ...base, predicted: true })).toMatchObject({
      kind: "predicted",
      estimated: true,
    });
  });
  it("[UT-BLM-08] ovulação e janela fértil são sempre estimativas", () => {
    expect(dayBloomie({ ...base, ovulation: true, fertile: true })).toMatchObject({
      kind: "ovulation",
      estimated: true,
    });
    expect(dayBloomie({ ...base, fertile: true })).toMatchObject({
      kind: "fertile",
      estimated: true,
    });
  });
  it("[UT-BLM-09] fase estimada aparece só quando não há nada mais específico", () => {
    expect(dayBloomie({ ...base, phase: "luteal" }).spec).toBe(PHASE_BLOOMIES.luteal);
    expect(dayBloomie(base)).toEqual({ spec: null, kind: "none", estimated: false });
  });
  it("[UT-BLM-10] humores desconhecidos são ignorados", () => {
    expect(dayBloomie({ ...base, moods: ["???"], phase: "follicular" }).kind).toBe("phase");
  });
});

describe("personagem principal da Home", () => {
  it("[UT-BLM-11] humor de hoje > fase atual > boas-vindas", () => {
    const withCycle = buildCycleOverview(
      [{ id: "1", start_date: "2026-12-01", end_date: null }],
      "2026-12-03",
    );
    expect(currentBloomie(["calm"], withCycle)).toMatchObject({
      source: "mood",
      spec: { id: "calm" },
    });
    expect(currentBloomie([], withCycle)).toMatchObject({
      source: "phase",
      spec: { id: "phase-menstrual" },
    });
    expect(currentBloomie([], buildCycleOverview([], "2026-12-03")).source).toBe("welcome");
  });
});

describe("resumo emocional", () => {
  it("[UT-BLM-12] sem registros não inventa números", () => {
    expect(moodPeriodSummary([])).toEqual({
      daysLogged: 0,
      dominant: null,
      dominantCount: 0,
      lightDaysPct: null,
      stabilityPct: null,
    });
  });
  it("[UT-BLM-13] humor dominante, dias leves e estabilidade", () => {
    const s = moodPeriodSummary([
      { log_date: "2026-12-01", moods: ["happy"] }, // +2
      { log_date: "2026-12-02", moods: ["happy", "calm"] }, // +1.5
      { log_date: "2026-12-03", moods: ["sad"] }, // −2 (queda grande)
      { log_date: "2026-12-04", moods: ["tired"] }, // −1
    ]);
    expect(s.daysLogged).toBe(4);
    expect(s.dominant).toBe("happy");
    expect(s.dominantCount).toBe(2);
    expect(s.lightDaysPct).toBe(50);
    expect(s.stabilityPct).toBe(67); // 2 de 3 transições variaram ≤ 1
  });
  it("[UT-BLM-14] estabilidade exige pelo menos dois dias", () => {
    expect(
      moodPeriodSummary([{ log_date: "2026-12-01", moods: ["calm"] }]).stabilityPct,
    ).toBeNull();
  });
});
