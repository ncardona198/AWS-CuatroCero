import {
  ALargeSmall,
  FileText,
  ListChecks,
  RotateCcw,
  Square,
  Volume2,
  VolumeX,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  vozSoportada: boolean | null;
  hablando: boolean;
  onEscuchar: () => void;
  porcentajeLetra: number;
  onLetra: () => void;
  enResumen: boolean;
  resumenDisponible: boolean;
  onResumen: () => void;
  puedeReiniciar: boolean;
  onReiniciar: () => void;
}

const boton =
  "flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-center text-[0.8125rem] leading-tight font-semibold text-foreground transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-55 xl:min-h-[4.5rem] xl:flex-row xl:justify-start xl:gap-3 xl:rounded-2xl xl:px-5 xl:py-4 xl:text-left xl:text-lg xl:shadow-suave";

/** Acciones siempre visibles: barra fija abajo en móvil, columna derecha en escritorio. */
export function ActionBar({
  vozSoportada,
  hablando,
  onEscuchar,
  porcentajeLetra,
  onLetra,
  enResumen,
  resumenDisponible,
  onResumen,
  puedeReiniciar,
  onReiniciar,
}: Props) {
  const sinVoz = vozSoportada === false;
  const IconoVoz = sinVoz ? VolumeX : hablando ? Square : Volume2;
  const IconoResumen = enResumen ? ListChecks : FileText;

  return (
    <aside
      aria-label="Acciones rápidas"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card px-2 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] xl:sticky xl:inset-x-auto xl:top-6 xl:bottom-auto xl:z-auto xl:self-start xl:border-0 xl:bg-transparent xl:p-0 print:hidden"
    >
      <p className="mb-3 hidden text-sm font-semibold tracking-wide text-muted-foreground uppercase xl:block">
        Ayudas
      </p>
      <div className="mx-auto grid max-w-2xl grid-cols-4 gap-1 xl:flex xl:max-w-none xl:flex-col xl:gap-3">
        <button
          type="button"
          onClick={onEscuchar}
          disabled={sinVoz}
          aria-pressed={hablando}
          className={cn(boton, "xl:bg-primary xl:text-primary-foreground xl:hover:bg-primary/90")}
        >
          <IconoVoz
            className="size-6 shrink-0 text-primary xl:text-primary-foreground"
            aria-hidden="true"
          />
          <span className="min-w-0">{sinVoz ? "Sin voz" : hablando ? "Detener" : "Escuchar"}</span>
        </button>

        <button
          type="button"
          onClick={onLetra}
          className={cn(boton, "xl:bg-letra xl:text-letra-foreground xl:hover:bg-letra/90")}
        >
          <ALargeSmall
            className="size-6 shrink-0 text-letra xl:text-letra-foreground"
            aria-hidden="true"
          />
          <span className="min-w-0">
            Letra grande
            <span className="sr-only xl:not-sr-only xl:block xl:text-sm xl:font-medium xl:opacity-90">
              {" "}
              Tamaño {porcentajeLetra} %
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={onResumen}
          disabled={!resumenDisponible}
          className={cn(boton, "xl:border xl:border-border xl:bg-card")}
        >
          <IconoResumen className="size-6 shrink-0 text-success-strong" aria-hidden="true" />
          <span className="min-w-0">{enResumen ? "Ver pasos" : "Ver resumen"}</span>
        </button>

        <button
          type="button"
          onClick={onReiniciar}
          disabled={!puedeReiniciar}
          className={cn(boton, "xl:border xl:border-border xl:bg-card")}
        >
          <RotateCcw className="size-6 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="min-w-0">Empezar de nuevo</span>
        </button>
      </div>
      {sinVoz && (
        <p className="mt-3 hidden text-sm text-muted-foreground xl:block">
          Tu navegador no permite leer en voz alta.
        </p>
      )}
    </aside>
  );
}
