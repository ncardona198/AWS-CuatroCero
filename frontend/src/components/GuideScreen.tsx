import { Clock } from "lucide-react";
import { ProgressRail } from "@/components/ProgressRail";
import { EmptyGuide } from "@/components/StatusScreens";
import { StepCard } from "@/components/StepCard";
import type { Guia, Respuestas } from "@/types";

interface Props {
  guia: Guia;
  indice: number;
  respuestas: Respuestas;
  onRespuesta: (posicion: number, valor: string) => void;
  onIr: (indice: number) => void;
  onAnterior: () => void;
  onSiguiente: () => void;
  onVolverInicio: () => void;
  autoLeer: boolean;
  onAutoLeer: (activo: boolean) => void;
  vozSoportada: boolean | null;
}

export function GuideScreen({
  guia,
  indice,
  respuestas,
  onRespuesta,
  onIr,
  onAnterior,
  onSiguiente,
  onVolverInicio,
  autoLeer,
  onAutoLeer,
  vozSoportada,
}: Props) {
  const total = guia.pasos.length;
  const paso = guia.pasos[indice];
  const porcentaje = total > 0 ? Math.round(((indice + 1) / total) * 100) : 0;

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <h1
          id="titulo-pantalla"
          tabIndex={-1}
          className="min-w-0 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl"
        >
          {guia.titulo_documento}
        </h1>
        {guia.tiempo_estimado && (
          <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-base font-semibold text-foreground">
            <Clock className="size-5 shrink-0 text-primary" aria-hidden="true" />
            <span>
              <span className="sr-only">Tiempo estimado: </span>
              {guia.tiempo_estimado}
            </span>
          </p>
        )}
      </div>

      {guia.resumen_facil && (
        <section aria-labelledby="titulo-resumen-general" className="tarjeta mt-6 p-4 sm:p-6">
          <h2 id="titulo-resumen-general" className="text-lg font-bold text-primary">
            Resumen general
          </h2>
          <p className="mt-2">{guia.resumen_facil}</p>
        </section>
      )}

      {!paso ? (
        <div className="mt-6">
          <EmptyGuide onVolver={onVolverInicio} />
        </div>
      ) : (
        <>
          <div className="mt-6">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 font-bold text-foreground">
              <p>
                Paso {indice + 1} de {total}
              </p>
              <p className="text-success-strong">{porcentaje} %</p>
            </div>
            <div
              role="progressbar"
              aria-label="Avance de la guía"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={porcentaje}
              aria-valuetext={`Paso ${indice + 1} de ${total}`}
              className="mt-2 h-3 overflow-hidden rounded-full bg-border"
            >
              <div
                className="h-full rounded-full bg-success transition-[width] duration-300"
                style={{ width: `${porcentaje}%` }}
              />
            </div>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-[clamp(12rem,22vw,17rem)_minmax(0,1fr)]">
            <div className="hidden lg:block">
              <div className="tarjeta sticky top-6 p-3">
                <ProgressRail pasos={guia.pasos} indice={indice} onIr={onIr} />
              </div>
            </div>

            <div className="min-w-0">
              <StepCard
                paso={paso}
                posicion={indice}
                total={total}
                respuesta={respuestas[String(indice)] ?? ""}
                onRespuesta={(valor) => onRespuesta(indice, valor)}
                onAnterior={onAnterior}
                onSiguiente={onSiguiente}
                autoLeer={autoLeer}
                onAutoLeer={onAutoLeer}
                vozSoportada={vozSoportada}
              />

              <details className="tarjeta mt-6 p-3 lg:hidden">
                <summary className="flex min-h-14 cursor-pointer items-center rounded-xl px-3 text-lg font-semibold text-foreground">
                  Ver todos los pasos
                </summary>
                <div className="mt-2">
                  <ProgressRail pasos={guia.pasos} indice={indice} onIr={onIr} />
                </div>
              </details>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
