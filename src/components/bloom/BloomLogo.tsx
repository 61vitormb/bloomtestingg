import { cn } from "@/lib/utils";
import { Bloomie } from "./Bloomie";

/** Marca do Bloom: o Bloomie de boas-vindas. */
export function BloomMark({ className, animated }: { className?: string; animated?: boolean }) {
  return (
    <span className={cn("inline-flex size-8 shrink-0", className)} aria-hidden="true">
      <Bloomie character="hello" size="100%" float={animated} />
    </span>
  );
}

export function BloomWordmark({ className }: { className?: string }) {
  return (
    <span className={cn("font-display inline-flex items-center gap-2 text-xl", className)}>
      <BloomMark />
      bloom
    </span>
  );
}
