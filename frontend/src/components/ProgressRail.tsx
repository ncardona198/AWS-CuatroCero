import { Check } from "lucide-react";
import type { Paso } from "@/types";
import { cn } from "@/lib/utils";

interface Props {
  pasos: Paso[];
  indice: number;
  onIr: (indice: number) => void;
}

/** Lista de pasos reales: completado, actual o pendiente. */
export function ProgressRail({ pasos, indice, onIr }: Props) {
  return (
    <nav aria-label="Pasos del trámite">
      <ol className="space-y-2">
        {pasos.map((paso, i) => {
          const completado = i < indice;
          const actual = i === indice;
          return (
            <li key={`${paso.numero}-${i}`}>
              <button
                type="button"
                onClick={() => onIr(i)}
                aria-current={actual ? "step" : undefined}
                className={cn(
                  "flex min-h-14 w-full items-start gap-3 rounded-2xl border border-transparent px-3 py-3 text-left text-base leading-snug transition-colors hover:bg-accent",
                  actual && "border-primary bg-primary-soft font-semibold text-foreground",
                  !actual && !completado && "text-muted-foreground",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold",
                    completado && "border-success bg-success text-success-foreground",
                    actual && "border-primary bg-primary text-primary-foreground",
                    !actual && !completado && "border-input bg-card text-muted-foreground",
                  )}
                >
                  {completado ? <Check className="size-4" strokeWidth={3} /> : i + 1}
                </span>
                <span className="min-w-0 break-words hyphens-auto">
                  <span className="sr-only">
                    Paso {i + 1}, {completado ? "completado" : actual ? "actual" : "pendiente"}:{" "}
                  </span>
                  {paso.titulo_paso}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
