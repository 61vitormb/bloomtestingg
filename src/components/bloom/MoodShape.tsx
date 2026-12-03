import { bloomieForMood } from "@/domain/bloomies";
import { Bloomie } from "./Bloomie";

interface MoodShapeProps {
  mood: string;
  size?: number;
  className?: string;
  float?: boolean;
  delay?: number;
}

/**
 * Representação de um humor em qualquer lugar do app: o Bloomie daquele humor.
 * Mantém a API antiga (MoodShape) para que todas as telas usem os personagens.
 */
export function MoodShape({ mood, size = 56, className, float, delay }: MoodShapeProps) {
  const spec = bloomieForMood(mood);
  if (!spec) return null;
  return (
    <Bloomie
      character={spec}
      size={size}
      className={className}
      float={float}
      delay={delay}
      blink={size >= 32}
    />
  );
}
