import { useEffect, useRef, useState } from "react";
import { Check, Copy, Printer, RotateCcw, Square, Volume2 } from "lucide-react";
import { BotonGrande } from "@/components/BotonGrande";
import { SIN_COMPLETAR, construirTextoResumen, respuestaDelPaso } from "@/lib/resumen";
import type { Guia, Respuestas } from "@/types";
import { cn } from "@/lib/utils";

interface Props {
  guia: Guia;
  respuestas: Respuestas;
  fecha: string;
  hablando: boolean;
  vozSoportada: boolean | null;
  onEscuchar: () => void;
  onReiniciar: () => void;
  onAviso: (titulo: string, detalle?: string) => void;
}

async function copiarTexto(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    // Respaldo para navegadores o contextos sin permiso de portapapeles.
    const area = document.createElement("textarea");
    area.value = texto;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

export function SummaryScreen({
  guia,
  respuestas,
  fecha,
  hablando,
  vozSoportada,
  onEscuchar,
  onReiniciar,
  onAviso,
}: Props) {
  const [copiado, setCopiado] = useState(false);
  const reloj = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (reloj.current) clearTimeout(reloj.current);
  }, []);

  const copiar = async () => {
    const ok = await copiarTexto(construirTextoResumen(guia, respuestas, fecha));
    if (!ok) {
      onAviso("No pudimos copiar el resumen", "Selecciona el texto de la hoja y cópialo a mano.");
      return;
    }
    setCopiado(true);
    onAviso("Resumen copiado", "Ya puedes pegarlo donde lo necesites.");
    if (reloj.current) clearTimeout(reloj.current);
    reloj.current = setTimeout(() => setCopiado(false), 2500);
  };

  return (
    <div className="mx-auto max-w-3xl">
      <article className="tarjeta p-4 sm:p-8 print:border-0 print:p-0 print:shadow-none">
        <p className="text-base font-bold tracking-wide text-primary uppercase">Hoja resumen</p>
        <h1
          id="titulo-pantalla"
          tabIndex={-1}
          className="mt-1 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl"
        >
          {guia.titulo_documento}
        </h1>
        <p className="mt-2 text-base text-muted-foreground">Fecha: {fecha}</p>
        {guia.resumen_facil && <p className="mt-4">{guia.resumen_facil}</p>}

        {guia.pasos.length === 0 ? (
          <p className="mt-6 text-muted-foreground">Este documento no tiene pasos para resumir.</p>
        ) : (
          <ol className="mt-6 divide-y divide-border border-t border-border">
            {guia.pasos.map((paso, i) => {
              const valor = respuestaDelPaso(paso, i, respuestas);
              const tieneRespuesta = Boolean(respuestas[String(i)]?.trim());
              return (
                <li key={`${paso.numero}-${i}`} className="py-5">
                  <h2 className="text-xl font-bold text-foreground">
                    <span className="text-primary">Paso {i + 1}.</span> {paso.titulo_paso}
                  </h2>
                  <p
                    className={cn(
                      "mt-2 break-words whitespace-pre-wrap",
                      tieneRespuesta ? "text-foreground" : "text-muted-foreground italic",
                      valor === SIN_COMPLETAR && "font-medium",
                    )}
                  >
                    {valor}
                  </p>
                </li>
              );
            })}
          </ol>
        )}
      </article>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 print:hidden">
        <BotonGrande onClick={copiar}>
          {copiado ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          {copiado ? "Copiado" : "Copiar todo"}
        </BotonGrande>
        <BotonGrande variant="outline" onClick={onEscuchar} disabled={vozSoportada === false}>
          {hablando ? <Square aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
          {hablando ? "Detener lectura" : "Escuchar resumen"}
        </BotonGrande>
        <BotonGrande variant="outline" onClick={() => window.print()}>
          <Printer aria-hidden="true" />
          Imprimir / PDF
        </BotonGrande>
        <BotonGrande variant="outline" onClick={onReiniciar}>
          <RotateCcw aria-hidden="true" />
          Empezar de nuevo
        </BotonGrande>
      </div>
    </div>
  );
}
