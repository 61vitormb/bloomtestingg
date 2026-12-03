import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { BloomMark } from "./BloomLogo";
import { Bloomie } from "./Bloomie";

/**
 * Turma de Bloomies com balão "Olá~" — ilustração das telas públicas.
 * Posições em % para escalar em qualquer largura.
 */
export function BloomieCrowd({ className }: { className?: string | undefined }) {
  const crew: { id: string; x: number; y: number; s: number; d: number }[] = [
    { id: "happy", x: 2, y: 30, s: 30, d: 0 },
    { id: "excited", x: 68, y: 6, s: 30, d: 0.8 },
    { id: "calm", x: 6, y: 64, s: 34, d: 1.6 },
    { id: "loving", x: 62, y: 56, s: 36, d: 0.4 },
    { id: "sensitive", x: 42, y: 2, s: 16, d: 1.2 },
    { id: "neutral", x: 44, y: 76, s: 14, d: 2 },
  ];
  return (
    <div
      className={className ?? "relative mx-auto aspect-square w-full max-w-md"}
      aria-hidden="true"
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full overflow-visible">
        <path
          d="M18 38 C30 18 52 12 62 22 S80 40 70 48"
          fill="none"
          stroke="#252124"
          strokeWidth="0.7"
          strokeLinecap="round"
          className="opacity-60"
        />
        <path
          d="M30 80 C44 70 56 88 66 74"
          fill="none"
          stroke="#252124"
          strokeWidth="0.7"
          strokeLinecap="round"
          className="opacity-60"
        />
      </svg>
      {crew.map((b) => (
        <span
          key={b.id}
          className="absolute"
          style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.s}%`, height: `${b.s}%` }}
        >
          <Bloomie character={b.id} size="100%" float delay={b.d} glow={b.s > 25} />
        </span>
      ))}
      <span className="absolute top-[44%] left-[36%] -rotate-6 rounded-[1.4rem] bg-[#252124] px-4 py-2 text-lg font-black text-white shadow-[var(--shadow-lift)] md:text-xl">
        Olá~
        <span className="absolute -bottom-1.5 left-6 size-3 rotate-45 bg-[#252124]" />
      </span>
    </div>
  );
}

/** Mantido por compatibilidade: a antiga flor agora é a turma de Bloomies. */
export function HeroFlower({ className }: { className?: string | undefined }) {
  return <BloomieCrowd className={className} />;
}

/**
 * Layout das telas públicas (boas-vindas, entrar, nova senha, onboarding).
 * Desktop: ilustração à esquerda e formulário à direita. Mobile: turma compacta no topo.
 */
export function AuthLayout({ children, visual }: { children: ReactNode; visual?: ReactNode }) {
  return (
    <div className="min-h-dvh bg-background lg:grid lg:grid-cols-[1.05fr_1fr]">
      <aside
        className="dawn relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-12"
        aria-hidden="true"
      >
        <Link to="/" className="relative z-10 flex items-center gap-2.5">
          <BloomMark className="size-11" />
          <span className="font-display text-3xl">bloom</span>
        </Link>
        <div className="relative z-10">{visual ?? <BloomieCrowd />}</div>
        <p className="relative z-10 max-w-sm text-sm font-semibold text-muted-foreground">
          Seu ciclo, seu humor e seu bem-estar — com uma turma que entende você. Estimativas
          transparentes, nunca diagnósticos.
        </p>
      </aside>
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-6 pt-6 pb-12 lg:max-w-lg lg:justify-center lg:px-12">
        <div className="dawn relative -mx-6 mb-6 overflow-hidden px-6 pb-2 lg:hidden">
          <Link to="/" className="flex items-center gap-2 pt-2">
            <BloomMark animated className="size-9" />
            <span className="font-display text-2xl">bloom</span>
          </Link>
          <BloomieCrowd className="relative mx-auto aspect-[1.6] w-full max-w-sm" />
        </div>
        <div className="animate-fade-up">{children}</div>
      </main>
    </div>
  );
}
