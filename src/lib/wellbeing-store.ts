/**
 * Sessões de respiração/meditação e checagens da rotina diária.
 * Ficam neste aparelho (não são dados de saúde do ciclo); são apagadas junto
 * com as preferências do aparelho na exclusão da conta.
 */
import { useSyncExternalStore } from "react";
import { addDays } from "@/domain/cycle";
import type { WellbeingSession } from "@/domain/wellbeing";

const KEY = "bloom:wellbeing:v1";

interface WellbeingData {
  sessions: WellbeingSession[];
  routine: Record<string, string[]>;
}

const EMPTY: WellbeingData = { sessions: [], routine: {} };
let cache: WellbeingData | null = null;
const listeners = new Set<() => void>();

export function normalizeWellbeing(raw: unknown): WellbeingData {
  if (!raw || typeof raw !== "object") return { sessions: [], routine: {} };
  const r = raw as Partial<WellbeingData>;
  const sessions = Array.isArray(r.sessions)
    ? r.sessions.filter(
        (s): s is WellbeingSession =>
          !!s &&
          (s.kind === "breath" || s.kind === "meditation") &&
          /^\d{4}-\d{2}-\d{2}$/.test(String(s.date)) &&
          Number.isFinite(s.seconds),
      )
    : [];
  const routine: Record<string, string[]> = {};
  if (r.routine && typeof r.routine === "object") {
    for (const [date, ids] of Object.entries(r.routine)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(date) && Array.isArray(ids))
        routine[date] = ids.filter((x) => typeof x === "string");
    }
  }
  return { sessions: sessions.slice(-300), routine };
}

function read(): WellbeingData {
  if (cache) return cache;
  try {
    const raw = typeof window !== "undefined" ? window.localStorage.getItem(KEY) : null;
    cache = normalizeWellbeing(raw ? JSON.parse(raw) : null);
  } catch {
    cache = { sessions: [], routine: {} };
  }
  return cache;
}

function write(next: WellbeingData) {
  cache = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* modo privado: mantém em memória */
  }
  listeners.forEach((l) => l());
}

export function useWellbeing(): WellbeingData {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    read,
    () => EMPTY,
  );
}

export function addSession(session: WellbeingSession) {
  const data = read();
  write({ ...data, sessions: [...data.sessions, session].slice(-300) });
}

export function toggleRoutine(date: string, id: string) {
  const data = read();
  const current = new Set(data.routine[date] ?? []);
  if (current.has(id)) current.delete(id);
  else current.add(id);
  const limit = addDays(date, -14);
  const routine = Object.fromEntries(
    Object.entries({ ...data.routine, [date]: [...current] }).filter(([d]) => d >= limit),
  );
  write({ ...data, routine });
}

export function resetWellbeing() {
  cache = null;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* ignora */
  }
  listeners.forEach((l) => l());
}
