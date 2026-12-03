import { memo, useId, type CSSProperties } from "react";
import {
  bloomieById,
  type BloomieExtra,
  type BloomieShape,
  type BloomieSpec,
} from "@/domain/bloomies";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Cores                                                               */
/* ------------------------------------------------------------------ */

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = parseInt(
    h.length === 3
      ? h
          .split("")
          .map((c) => c + c)
          .join("")
      : h,
    16,
  );
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function mixHex(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const c = (x: number, y: number) =>
    Math.round(x + (y - x) * t)
      .toString(16)
      .padStart(2, "0");
  return `#${c(r1, r2)}${c(g1, g2)}${c(b1, b2)}`;
}

const INK = "#252124";

/* ------------------------------------------------------------------ */
/* Corpos (gerados por função polar, com cache)                        */
/* ------------------------------------------------------------------ */

const CX = 50;
const CY = 54;
const pathCache = new Map<BloomieShape, string>();

function polarPath(r: (t: number) => number, sx = 1, sy = 1, steps = 120): string {
  const pts: string[] = [];
  for (let i = 0; i < steps; i += 1) {
    const t = -Math.PI / 2 + (i / steps) * Math.PI * 2;
    const rr = r(t);
    pts.push(
      `${(CX + Math.cos(t) * rr * sx).toFixed(2)} ${(CY + Math.sin(t) * rr * sy).toFixed(2)}`,
    );
  }
  return `M${pts.join("L")}Z`;
}

export function bodyPath(shape: BloomieShape): string {
  const cached = pathCache.get(shape);
  if (cached) return cached;
  let d: string;
  switch (shape) {
    case "flower":
      d = polarPath((t) => 38 + 3.4 * Math.cos(5 * (t + Math.PI / 2)));
      break;
    case "cloud":
      d = polarPath((t) => 37 + 3.4 * Math.cos(6 * t) + 1.4 * Math.cos(3 * t), 1.09, 0.93);
      break;
    case "burst":
      d = polarPath((t) => 38 + 3 * Math.cos(8 * (t + Math.PI / 2)));
      break;
    case "drop":
      d = polarPath((t) => {
        const up = Math.cos(t + Math.PI / 2); // 1 no topo
        return 37 + 15 * Math.max(0, up) ** 5;
      });
      break;
    case "heart": {
      const pts: string[] = [];
      for (let i = 0; i < 120; i += 1) {
        const t = (i / 120) * Math.PI * 2;
        const x = 16 * Math.sin(t) ** 3;
        const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        pts.push(`${(CX + x * 2.75).toFixed(2)} ${(CY + 4 - y * 2.6).toFixed(2)}`);
      }
      d = `M${pts.join("L")}Z`;
      break;
    }
    default:
      d = polarPath(() => 40);
  }
  pathCache.set(shape, d);
  return d;
}

/* ------------------------------------------------------------------ */
/* Rosto                                                               */
/* ------------------------------------------------------------------ */

const EYE_Y = 49;
const EYE_X = [38.5, 61.5] as const;

function Eye({ kind, x, body }: { kind: BloomieSpec["eyes"]; x: number; body: string }) {
  const y = EYE_Y;
  const stroke = { stroke: INK, strokeWidth: 3.2, strokeLinecap: "round" as const, fill: "none" };
  switch (kind) {
    case "happy":
      return <path d={`M${x - 5} ${y + 2} Q${x} ${y - 5} ${x + 5} ${y + 2}`} {...stroke} />;
    case "closed":
      return <path d={`M${x - 5} ${y - 1} Q${x} ${y + 4.5} ${x + 5} ${y - 1}`} {...stroke} />;
    case "dots":
      return <circle cx={x} cy={y} r={2.9} fill={INK} />;
    case "half":
      return (
        <g>
          <path d={`M${x - 5} ${y} A5 5 0 0 0 ${x + 5} ${y} Z`} fill={INK} />
          <path d={`M${x - 6} ${y - 0.3} L${x + 6} ${y - 0.3}`} {...stroke} strokeWidth={2.6} />
        </g>
      );
    case "star":
      return (
        <g transform={`translate(${x} ${y})`}>
          <path
            d="M0 -7 C1 -2 2 -1 7 0 C2 1 1 2 0 7 C-1 2 -2 1 -7 0 C-2 -1 -1 -2 0 -7Z"
            fill={INK}
          />
          <circle cx={-1.6} cy={-1.6} r={1.1} fill="#fff" />
        </g>
      );
    case "wide":
      return (
        <g>
          <circle cx={x} cy={y} r={6.6} fill="#fff" />
          <circle cx={x + 0.6} cy={y + 0.9} r={3.6} fill={INK} />
          <circle cx={x - 0.7} cy={y - 0.6} r={1.2} fill="#fff" />
        </g>
      );
    case "droopy": {
      const outer = x < 50 ? -1 : 1;
      return (
        <g>
          <ellipse cx={x} cy={y + 0.5} rx={4.4} ry={5} fill={INK} />
          <path
            d={`M${x - 6} ${y - 6} L${x + 6} ${y - 6} L${x + 6 * outer} ${y - 0.5} Z`}
            fill={body}
          />
          <circle cx={x - 1.3} cy={y + 1.6} r={1.3} fill="#fff" />
        </g>
      );
    }
    case "heart":
      return (
        <g transform={`translate(${x} ${y})`}>
          <path
            d="M0 4.6 C-6 0.6 -5.6 -4.6 -2.6 -4.6 C-1.2 -4.6 -0.4 -3.6 0 -2.6 C0.4 -3.6 1.2 -4.6 2.6 -4.6 C5.6 -4.6 6 0.6 0 4.6Z"
            fill={INK}
          />
          <circle cx={-2.2} cy={-2.2} r={0.9} fill="#fff" />
        </g>
      );
    default:
      return (
        <g>
          <ellipse cx={x} cy={y} rx={4.6} ry={5.6} fill={INK} />
          <circle cx={x - 1.4} cy={y - 2} r={1.6} fill="#fff" />
        </g>
      );
  }
}

function Brows({ kind }: { kind: BloomieSpec["brows"] }) {
  const s = { stroke: INK, strokeWidth: 3, strokeLinecap: "round" as const, fill: "none" };
  if (kind === "angry")
    return (
      <g>
        <path d="M31 37.5 L43 41.5" {...s} />
        <path d="M69 37.5 L57 41.5" {...s} />
      </g>
    );
  if (kind === "worried")
    return (
      <g>
        <path d="M32 41 L43 37" {...s} />
        <path d="M68 41 L57 37" {...s} />
      </g>
    );
  if (kind === "raised")
    return (
      <g>
        <path d="M33.5 39 Q38.5 35 43.5 38.5" {...s} strokeWidth={2.6} />
        <path d="M56.5 38.5 Q61.5 35 66.5 39" {...s} strokeWidth={2.6} />
      </g>
    );
  return null;
}

function Mouth({ kind }: { kind: BloomieSpec["mouth"] }) {
  const s = { stroke: INK, strokeWidth: 3, strokeLinecap: "round" as const, fill: "none" };
  switch (kind) {
    case "grin":
      return (
        <g>
          <path
            d="M41 60.5 Q50 74 59 60.5 Z"
            fill={INK}
            stroke={INK}
            strokeWidth={2}
            strokeLinejoin="round"
          />
          <ellipse cx={50} cy={66.5} rx={4.2} ry={2.2} fill="#FF8FA6" />
        </g>
      );
    case "flat":
      return <path d="M44.5 63.5 L55.5 63.5" {...s} />;
    case "frown":
      return <path d="M43 67 Q50 59.5 57 67" {...s} />;
    case "wavy":
      return (
        <path
          d="M41.5 64.5 Q44.5 61.5 47.5 64.5 Q50.5 67.5 53.5 64.5 Q56.5 61.5 59 64"
          {...s}
          strokeWidth={2.6}
        />
      );
    case "o":
      return <ellipse cx={50} cy={64.5} rx={3} ry={3.6} fill={INK} />;
    case "small":
      return <path d="M46 63 Q50 66.5 54 63" {...s} strokeWidth={2.6} />;
    default:
      return <path d="M42 61.5 Q50 69 58 61.5" {...s} />;
  }
}

function Extra({ kind }: { kind: BloomieExtra }) {
  switch (kind) {
    case "blush":
      return (
        <g fill="#FF4F72" opacity={0.32}>
          <ellipse cx={30} cy={59} rx={5.4} ry={3.2} />
          <ellipse cx={70} cy={59} rx={5.4} ry={3.2} />
        </g>
      );
    case "tear":
      return (
        <path
          d="M65 56 C66.6 59.5 68 61.4 68 63.2 A3 3 0 0 1 62 63.2 C62 61.4 63.4 59.5 65 56Z"
          fill="#fff"
          opacity={0.9}
        />
      );
    case "sweat":
      return (
        <path
          d="M79 24 C81 28.5 83 31 83 33.2 A4 4 0 0 1 75 33.2 C75 31 77 28.5 79 24Z"
          fill="#fff"
          opacity={0.92}
        />
      );
    case "zzz":
      return (
        <g
          fill={INK}
          fontFamily="Nunito, ui-rounded, sans-serif"
          fontWeight={900}
          className="bloomie-zzz"
        >
          <text x={74} y={27} fontSize={15}>
            z
          </text>
          <text x={85} y={15} fontSize={11}>
            z
          </text>
        </g>
      );
    case "sparkle":
      return (
        <g fill="#fff" stroke="#F47BA8" strokeWidth={0.9} strokeLinejoin="round">
          <path
            transform="translate(81 20)"
            d="M0 -6 C0.8 -1.6 1.6 -0.8 6 0 C1.6 0.8 0.8 1.6 0 6 C-0.8 1.6 -1.6 0.8 -6 0 C-1.6 -0.8 -0.8 -1.6 0 -6Z"
            className="bloomie-twinkle"
          />
          <path
            transform="translate(19 30) scale(0.6)"
            d="M0 -6 C0.8 -1.6 1.6 -0.8 6 0 C1.6 0.8 0.8 1.6 0 6 C-0.8 1.6 -1.6 0.8 -6 0 C-1.6 -0.8 -0.8 -1.6 0 -6Z"
            opacity={0.85}
          />
        </g>
      );
    case "drop":
      return (
        <g transform="translate(78 76)">
          <path
            d="M0 -8 C3 -3.4 6 -0.2 6 2.6 A6 6 0 0 1 -6 2.6 C-6 -0.2 -3 -3.4 0 -8Z"
            fill="#E83D52"
            stroke="#fff"
            strokeWidth={2}
          />
          <ellipse cx={-2} cy={1.4} rx={1.4} ry={2} fill="#fff" opacity={0.8} />
        </g>
      );
    case "moon":
      return <path d="M20 10 A10 10 0 1 0 30 22 A8 8 0 1 1 20 10Z" fill="#FFD3E1" />;
    default:
      return null;
  }
}

/* ------------------------------------------------------------------ */
/* Componente                                                          */
/* ------------------------------------------------------------------ */

export interface BloomieProps {
  /** Personagem (spec completa) ou id (ex.: "happy", "phase-menstrual", "breath"). */
  character: BloomieSpec | string;
  size?: number | string | undefined;
  /** Flutua suavemente. */
  float?: boolean | undefined;
  /** Pisca de vez em quando (desligado em olhos fechados). */
  blink?: boolean | undefined;
  /** Halo difuso ao redor (estilo "brilho de silicone"). */
  glow?: boolean | undefined;
  /** Reage ao toque/clique com uma leve compressão. */
  interactive?: boolean | undefined;
  /** "ghost" = contorno tracejado, usado para estimativas. */
  variant?: "solid" | "ghost" | undefined;
  /** Rótulo acessível; sem ele o personagem é decorativo. */
  label?: string | undefined;
  /** Atraso das animações (em segundos) para que vários não se movam em sincronia. */
  delay?: number | undefined;
  className?: string | undefined;
  style?: CSSProperties | undefined;
}

/**
 * Bloomie: personagem gráfico próprio do Bloom (SVG, sem imagens externas).
 * Volume e brilho vêm de gradiente radial + reflexo desfocado; o rosto é
 * vetorial e muda conforme o humor ou a fase.
 */
export const Bloomie = memo(function Bloomie({
  character,
  size = 64,
  float = false,
  blink = true,
  glow = false,
  interactive = false,
  variant = "solid",
  label,
  delay = 0,
  className,
  style,
}: BloomieProps) {
  const uid = useId().replace(/[:«»]/g, "");
  const spec = typeof character === "string" ? bloomieById(character) : character;
  const base = spec.color;
  const light = mixHex(base, "#ffffff", 0.58);
  const deep = mixHex(base, "#6e0f2c", 0.3);
  const d = bodyPath(spec.shape);
  const canBlink = blink && !["closed", "happy", "half"].includes(spec.eyes);
  const ghost = variant === "ghost";

  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-bloomie={spec.id}
      className={cn(
        "bloomie relative inline-flex shrink-0 select-none",
        float && "bloomie-float",
        interactive && "bloomie-interactive",
        className,
      )}
      style={{ width: size, height: size, animationDelay: `${delay}s`, ...style }}
    >
      <svg viewBox="0 0 100 100" className="size-full overflow-visible">
        <defs>
          <radialGradient id={`${uid}-body`} cx="36%" cy="28%" r="78%">
            <stop offset="0%" stopColor={light} />
            <stop offset="48%" stopColor={base} />
            <stop offset="100%" stopColor={deep} />
          </radialGradient>
          <radialGradient id={`${uid}-rim`} cx="70%" cy="88%" r="55%">
            <stop offset="0%" stopColor={mixHex(base, "#ffffff", 0.35)} stopOpacity={0.55} />
            <stop offset="100%" stopColor={base} stopOpacity={0} />
          </radialGradient>
          {/* brilho e sombra com gradientes (sem filtros: leve para celulares) */}
          <radialGradient id={`${uid}-hl`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff" stopOpacity={0.75} />
            <stop offset="100%" stopColor="#fff" stopOpacity={0} />
          </radialGradient>
          <radialGradient id={`${uid}-shadow`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={deep} stopOpacity={0.3} />
            <stop offset="100%" stopColor={deep} stopOpacity={0} />
          </radialGradient>
          {glow ? (
            <filter id={`${uid}-glow`} x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="7" />
            </filter>
          ) : null}
          <clipPath id={`${uid}-clip`}>
            <path d={d} />
          </clipPath>
        </defs>

        {ghost ? (
          <path
            d={d}
            fill={mixHex(base, "#ffffff", 0.86)}
            stroke={base}
            strokeWidth={3}
            strokeDasharray="5 5"
          />
        ) : (
          <>
            {glow ? <path d={d} fill={base} opacity={0.45} filter={`url(#${uid}-glow)`} /> : null}
            <ellipse cx={50} cy={96} rx={30} ry={5} fill={`url(#${uid}-shadow)`} />
            <g className="bloomie-body">
              <path d={d} fill={`url(#${uid}-body)`} />
              <g clipPath={`url(#${uid}-clip)`}>
                <path d={d} fill={`url(#${uid}-rim)`} />
                <ellipse
                  cx={35}
                  cy={29}
                  rx={17}
                  ry={10}
                  transform="rotate(-28 35 29)"
                  fill={`url(#${uid}-hl)`}
                />
                <circle cx={31} cy={26} r={2.6} fill="#fff" opacity={0.85} />
              </g>
            </g>
          </>
        )}

        <g
          className="bloomie-face"
          opacity={ghost ? 0.55 : 1}
          transform="translate(50 56) scale(1.24) translate(-50 -56)"
        >
          {!ghost
            ? spec.extras
                .filter((e) => e === "blush" || e === "tear")
                .map((e) => <Extra key={e} kind={e} />)
            : null}
          <Brows kind={spec.brows} />
          <g
            className={canBlink ? "bloomie-eyes" : undefined}
            style={{ animationDelay: `${delay * 1.7}s` }}
          >
            <Eye kind={spec.eyes} x={EYE_X[0]} body={base} />
            <Eye kind={spec.eyes} x={EYE_X[1]} body={base} />
          </g>
          <Mouth kind={spec.mouth} />
        </g>
        {!ghost
          ? spec.extras
              .filter((e) => e !== "blush" && e !== "tear")
              .map((e) => <Extra key={e} kind={e} />)
          : null}
      </svg>
    </span>
  );
});
