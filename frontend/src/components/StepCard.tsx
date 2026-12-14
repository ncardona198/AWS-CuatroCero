import { useId, type KeyboardEvent } from "react";
import { ArrowLeft, ArrowRight, FileText, Lightbulb } from "lucide-react";
import { BotonGrande } from "@/components/BotonGrande";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { limpiarEjemplo } from "@/lib/resumen";
import type { Paso } from "@/types";

interface Props {
  paso: Paso;
  posicion: number;
  total: number;
  respuesta: string;
  onRespuesta: (valor: string) => void;
  onAnterior: () => void;
  onSiguiente: () => void;
  autoLeer: boolean;
  onAutoLeer: (activo: boolean) => void;
  vozSoportada: boolean | null;
}

/** Un único paso de la guía, con su explicación, ejemplo y respuesta opcional. */
export function StepCard({
  paso,
  posicion,
  total,
  respuesta,
  onRespuesta,
  onAnterior,
  onSiguiente,
  autoLeer,
  onAutoLeer,
  vozSoportada,
}: Props) {
  const idRespuesta = useId();
  const idAyuda = useId();
  const idAuto = useId();
  const esUltimo = posicion === total - 1;
  const ejemplo = limpiarEjemplo(paso.ejemplo);

  // Enter avanza desde el título o la tarjeta; dentro del cuadro de texto, Ctrl/⌘ + Enter.
  const alTeclear = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== "Enter" || e.defaultPrevented) return;
    const origen = e.target as HTMLElement;
    if (origen.tagName === "TEXTAREA") {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        onSiguiente();
      }
      return;
    }
    if (origen.closest("button, a, input, [role='switch']")) return;
    e.preventDefault();
    onSiguiente();
  };

  return (
    <section aria-labelledby="titulo-paso" className="tarjeta p-4 sm:p-8" onKeyDown={alTeclear}>
      <span className="inline-flex items-center rounded-full bg-primary-soft px-4 py-1 text-base font-bold text-primary">
        Paso {posicion + 1}
      </span>
      <h2
        id="titulo-paso"
        tabIndex={-1}
        className="mt-4 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl"
      >
        {paso.titulo_paso}
      </h2>
      {paso.explicacion_facil && <p className="mt-4 text-foreground">{paso.explicacion_facil}</p>}

      {ejemplo && (
        <div className="mt-6 rounded-2xl border border-aviso-border bg-aviso-soft p-4 sm:p-5">
          <h3 className="flex items-center gap-2 text-lg font-bold text-aviso-foreground">
            <Lightbulb className="size-5 shrink-0" aria-hidden="true" />
            Ejemplo cotidiano
          </h3>
          <p className="mt-2 text-aviso-foreground">{ejemplo}</p>
        </div>
      )}

      {paso.requiere_respuesta && (
        <div className="mt-6">
          <Label htmlFor={idRespuesta} className="mb-2 block text-lg font-semibold text-foreground">
            Tu respuesta
          </Label>
          <Textarea
            id={idRespuesta}
            value={respuesta}
            onChange={(e) => onRespuesta(e.target.value)}
            placeholder={paso.placeholder || "Escribe aquí tu respuesta"}
            aria-describedby={idAyuda}
            className="min-h-32 rounded-2xl border-input bg-card p-4 text-lg leading-relaxed md:text-lg"
          />
          <p id={idAyuda} className="mt-2 text-base text-muted-foreground">
            Puedes dejarlo en blanco y completarlo después. Se guarda solo en este dispositivo.
          </p>
        </div>
      )}

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        <BotonGrande type="button" variant="outline" onClick={onAnterior} disabled={posicion === 0}>
          <ArrowLeft aria-hidden="true" />
          Anterior
        </BotonGrande>
        <BotonGrande
          type="button"
          onClick={onSiguiente}
          className={esUltimo ? "bg-success-strong hover:bg-success-strong/90" : undefined}
        >
          {esUltimo ? (
            <>
              <FileText aria-hidden="true" />
              Ver resumen
            </>
          ) : (
            <>
              Siguiente
              <ArrowRight aria-hidden="true" />
            </>
          )}
        </BotonGrande>
      </div>

      {vozSoportada !== false && (
        <div className="mt-6 flex min-h-14 items-center gap-4 border-t border-border pt-5">
          <Switch id={idAuto} checked={autoLeer} onCheckedChange={onAutoLeer} className="shrink-0" />
          <Label htmlFor={idAuto} className="block min-w-0 cursor-pointer py-3 text-base leading-snug font-medium text-foreground">
            Leer cada paso en voz alta al abrirlo
          </Label>
        </div>
      )}
    </section>
  );
}
