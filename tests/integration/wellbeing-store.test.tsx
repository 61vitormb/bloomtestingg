/**
 * Integração: hook useWellbeing ⇄ armazenamento do aparelho (localStorage).
 * Sessões de respiração/meditação e marcações da rotina de autocuidado.
 */
import { afterEach, describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import {
  addSession,
  normalizeWellbeing,
  resetWellbeing,
  toggleRoutine,
  useWellbeing,
} from "@/lib/wellbeing-store";

const KEY = "bloom:wellbeing:v1";

afterEach(() => {
  act(() => resetWellbeing());
});

describe("armazenamento de bem-estar", () => {
  it("[IT-WB-01] sessão concluída aparece no hook e é gravada no aparelho", () => {
    const { result } = renderHook(() => useWellbeing());
    expect(result.current.sessions).toEqual([]);
    act(() => addSession({ kind: "breath", date: "2026-12-03", seconds: 180 }));
    expect(result.current.sessions).toEqual([{ kind: "breath", date: "2026-12-03", seconds: 180 }]);
    expect(JSON.parse(localStorage.getItem(KEY)!).sessions).toHaveLength(1);
  });

  it("[IT-WB-02] marcar e desmarcar um item da rotina; dias com mais de 14 dias são descartados", () => {
    const { result } = renderHook(() => useWellbeing());
    act(() => toggleRoutine("2026-11-01", "water"));
    act(() => toggleRoutine("2026-12-03", "water"));
    act(() => toggleRoutine("2026-12-03", "move"));
    expect(result.current.routine).toEqual({ "2026-12-03": ["water", "move"] });
    act(() => toggleRoutine("2026-12-03", "water"));
    expect(result.current.routine["2026-12-03"]).toEqual(["move"]);
  });

  it("[IT-WB-03] dados corrompidos no aparelho não quebram a tela", () => {
    localStorage.setItem(KEY, "{não é json");
    const { result } = renderHook(() => useWellbeing());
    expect(result.current).toEqual({ sessions: [], routine: {} });
    expect(
      normalizeWellbeing({
        sessions: [
          { kind: "breath", date: "2026-12-01", seconds: 60 },
          { kind: "hack", date: "2026-12-01", seconds: 60 },
          { kind: "meditation", date: "ontem", seconds: 60 },
          { kind: "meditation", date: "2026-12-01", seconds: Number.NaN },
        ],
        routine: { "2026-12-01": ["water", 3], invalida: ["x"] },
      }),
    ).toEqual({
      sessions: [{ kind: "breath", date: "2026-12-01", seconds: 60 }],
      routine: { "2026-12-01": ["water"] },
    });
  });

  it("[IT-WB-04] exclusão da conta apaga os dados de bem-estar do aparelho", () => {
    const { result } = renderHook(() => useWellbeing());
    act(() => addSession({ kind: "meditation", date: "2026-12-03", seconds: 300 }));
    act(() => resetWellbeing());
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(result.current.sessions).toEqual([]);
  });
});
