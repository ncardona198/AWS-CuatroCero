import { useEffect, useState } from "react";
import { CircleAlert, FileSearch, Loader2 } from "lucide-react";
import { BotonGrande } from "@/components/BotonGrande";
import { Skeleton } from "@/components/ui/skeleton";

const MENSAJES = ["Leyendo tu documento…", "Quitando la jerga legal…", "Armando tu guía…"];

export function AnalyzingScreen({ onCancelar }: { onCancelar: () => void }) {
  const [indice, setIndice] = useState(0);

  useEffect(() => {
    const reloj = setInterval(() => setIndice((i) => (i + 1) % MENSAJES.length), 2000);
    return () => clearInterval(reloj);
  }, []);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="tarjeta p-5 text-center sm:p-10">
        <Loader2 className="mx-auto size-12 text-primary motion-safe:animate-spin" aria-hidden="true" />
        <h1
          id="titulo-pantalla"
          tabIndex={-1}
          className="mt-5 text-2xl font-extrabold tracking-tight sm:text-3xl"
        >
          Estamos preparando tu guía
        </h1>
        <p role="status" aria-live="polite" className="mt-3 text-xl font-medium text-primary">
          {MENSAJES[indice]}
        </p>
        <div className="mt-8 space-y-3" aria-hidden="true">
          <Skeleton className="h-5 w-3/4 rounded-full" />
          <Skeleton className="h-5 w-full rounded-full" />
          <Skeleton className="h-5 w-5/6 rounded-full" />
          <Skeleton className="h-24 w-full rounded-2xl" />
        </div>
        <BotonGrande variant="outline" className="mt-8 w-full sm:w-auto" onClick={onCancelar}>
          Cancelar
        </BotonGrande>
      </div>
    </div>
  );
}

interface ErrorProps {
  detalle: string;
  onReintentar: () => void;
  onEjemplo: () => void;
  onVolver: () => void;
}

export function ErrorScreen({ detalle, onReintentar, onEjemplo, onVolver }: ErrorProps) {
  return (
    <div className="mx-auto max-w-2xl">
      <div className="tarjeta p-5 text-center sm:p-10">
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-destructive-soft text-destructive">
          <CircleAlert className="size-7" aria-hidden="true" />
        </span>
        <h1
          id="titulo-pantalla"
          tabIndex={-1}
          className="mt-5 text-2xl font-extrabold tracking-tight sm:text-3xl"
        >
          No pudimos analizar el documento
        </h1>
        <p role="alert" className="mt-3 text-muted-foreground">
          {detalle}
        </p>
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <BotonGrande onClick={onReintentar}>Reintentar</BotonGrande>
          <BotonGrande variant="outline" onClick={onEjemplo}>
            Usar ejemplo
          </BotonGrande>
        </div>
        <BotonGrande variant="ghost" className="mt-3 w-full" onClick={onVolver}>
          Volver al inicio
        </BotonGrande>
      </div>
    </div>
  );
}

export function EmptyGuide({ onVolver }: { onVolver: () => void }) {
  return (
    <div className="tarjeta p-5 text-center sm:p-10">
      <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary">
        <FileSearch className="size-7" aria-hidden="true" />
      </span>
      <h2 className="mt-5 text-2xl font-extrabold tracking-tight">No encontramos pasos en este documento</h2>
      <p className="mx-auto mt-3 max-w-lg text-muted-foreground">
        Puede que el archivo esté borroso o que no sea un trámite. Prueba con una foto más nítida o pega el
        texto directamente.
      </p>
      <BotonGrande className="mt-8 w-full sm:w-auto" onClick={onVolver}>
        Probar con otro documento
      </BotonGrande>
    </div>
  );
}
