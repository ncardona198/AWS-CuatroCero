import { useEffect, useId, useRef, useState, type DragEvent } from "react";
import { FileText, ShieldCheck, Sparkles, Upload, X } from "lucide-react";
import { EXTENSIONES_PERMITIDAS, validarArchivo } from "@/api";
import { BotonGrande } from "@/components/BotonGrande";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface Props {
  archivo: File | null;
  onArchivo: (archivo: File | null) => void;
  texto: string;
  onTexto: (texto: string) => void;
  demo: boolean;
  onDemo: (activo: boolean) => void;
  onAnalizar: () => void;
  onEjemplo: () => void;
}

function tamanoLegible(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function UploadScreen({
  archivo,
  onArchivo,
  texto,
  onTexto,
  demo,
  onDemo,
  onAnalizar,
  onEjemplo,
}: Props) {
  const entrada = useRef<HTMLInputElement>(null);
  const [arrastrando, setArrastrando] = useState(false);
  const [errorArchivo, setErrorArchivo] = useState("");
  const [vistaPrevia, setVistaPrevia] = useState<string | null>(null);
  const idTexto = useId();
  const idDemo = useId();
  const idAyuda = useId();

  useEffect(() => {
    if (!archivo || !archivo.type.startsWith("image/")) {
      setVistaPrevia(null);
      return;
    }
    const url = URL.createObjectURL(archivo);
    setVistaPrevia(url);
    return () => URL.revokeObjectURL(url);
  }, [archivo]);

  const recibir = (candidato: File | undefined) => {
    if (!candidato) return;
    const problema = validarArchivo(candidato);
    if (problema) {
      setErrorArchivo(problema);
      return;
    }
    setErrorArchivo("");
    onArchivo(candidato);
  };

  const alSoltar = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setArrastrando(false);
    recibir(e.dataTransfer.files[0]);
  };

  const quitar = () => {
    onArchivo(null);
    setErrorArchivo("");
    if (entrada.current) entrada.current.value = "";
  };

  const puedeAnalizar = Boolean(archivo) || texto.trim().length > 0;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="text-center">
        <h1
          id="titulo-pantalla"
          tabIndex={-1}
          className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl"
        >
          Entiende tu trámite en minutos
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
          Sube tu documento o pega el texto. Te lo explicamos paso a paso, con palabras sencillas.
        </p>
      </div>

      <form
        className="tarjeta mt-8 p-4 sm:p-7"
        onSubmit={(e) => {
          e.preventDefault();
          if (puedeAnalizar) onAnalizar();
        }}
      >
        <input
          ref={entrada}
          type="file"
          accept={EXTENSIONES_PERMITIDAS}
          className="sr-only"
          tabIndex={-1}
          aria-label="Archivo del documento"
          onChange={(e) => recibir(e.target.files?.[0])}
        />

        {archivo ? (
          <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-primary-soft p-4">
            {vistaPrevia ? (
              <img
                src={vistaPrevia}
                alt={`Vista previa de ${archivo.name}`}
                className="size-20 shrink-0 rounded-xl border border-border bg-card object-cover"
              />
            ) : (
              <span className="flex size-20 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-primary">
                <FileText className="size-9" aria-hidden="true" />
              </span>
            )}
            <div className="min-w-0 flex-1 basis-40">
              <p className="font-semibold break-words text-foreground">{archivo.name}</p>
              <p className="text-base text-muted-foreground">
                {archivo.type === "application/pdf" ? "PDF" : "Imagen"} · {tamanoLegible(archivo.size)}
              </p>
            </div>
            <BotonGrande type="button" variant="outline" onClick={quitar} className="bg-card">
              <X aria-hidden="true" />
              Quitar archivo
            </BotonGrande>
          </div>
        ) : (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setArrastrando(true);
            }}
            onDragLeave={() => setArrastrando(false)}
            onDrop={alSoltar}
            className={cn(
              "flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-input bg-background px-4 py-8 text-center transition-colors",
              arrastrando && "border-primary bg-primary-soft",
            )}
          >
            <span className="flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary">
              <Upload className="size-7" aria-hidden="true" />
            </span>
            <p className="font-semibold text-foreground">Arrastra tu documento aquí</p>
            <p className="text-base text-muted-foreground">PDF, PNG o JPG, de hasta 10 MB</p>
            <BotonGrande type="button" variant="outline" className="bg-card" onClick={() => entrada.current?.click()}>
              Elegir archivo
            </BotonGrande>
          </div>
        )}

        <p aria-live="polite" className="mt-2 min-h-0 text-base font-medium text-destructive">
          {errorArchivo}
        </p>

        <div className="my-5 flex items-center gap-4" role="presentation">
          <span className="h-px flex-1 bg-border" />
          <span className="text-base font-medium text-muted-foreground">o pega el texto</span>
          <span className="h-px flex-1 bg-border" />
        </div>

        <Label htmlFor={idTexto} className="mb-2 block text-lg font-semibold text-foreground">
          Texto del documento
        </Label>
        <Textarea
          id={idTexto}
          value={texto}
          onChange={(e) => onTexto(e.target.value)}
          placeholder="Pega aquí el texto de tu trámite…"
          className="min-h-36 rounded-2xl border-input bg-card p-4 text-lg leading-relaxed md:text-lg"
        />

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <BotonGrande type="submit" disabled={!puedeAnalizar} aria-describedby={idAyuda}>
            Analizar documento
          </BotonGrande>
          <BotonGrande type="button" variant="outline" onClick={onEjemplo}>
            <Sparkles aria-hidden="true" />
            Probar con un ejemplo
          </BotonGrande>
        </div>
        <p id={idAyuda} className="mt-3 text-base text-muted-foreground">
          {puedeAnalizar
            ? "Todo listo. Pulsa «Analizar documento» para armar tu guía."
            : "Para analizar, sube un archivo o pega un texto."}
        </p>

        <div className="mt-6 flex min-h-14 items-center gap-4 rounded-2xl border border-border bg-background p-4">
          <Switch
            id={idDemo}
            checked={demo}
            onCheckedChange={onDemo}
            aria-describedby={`${idDemo}-nota`}
            className="shrink-0"
          />
          <div className="min-w-0">
            <Label
              htmlFor={idDemo}
              className="block cursor-pointer py-1 text-lg leading-snug font-semibold text-foreground"
            >
              Usar datos de ejemplo
            </Label>
            <p id={`${idDemo}-nota`} className="text-base text-muted-foreground">
              {demo
                ? "Modo demostración: no se envía nada a ningún servidor."
                : "Tu documento se enviará al servidor para analizarlo."}
            </p>
          </div>
        </div>
      </form>

      <p className="mt-6 flex items-start justify-center gap-2 text-base text-muted-foreground">
        <ShieldCheck className="mt-1 size-5 shrink-0 text-success-strong" aria-hidden="true" />
        <span>
          No guardamos tus documentos: solo se usan para armar tu guía. Tus respuestas se quedan en este
          dispositivo.
        </span>
      </p>
    </div>
  );
}
