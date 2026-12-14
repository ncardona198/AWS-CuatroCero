import { BookOpen } from "lucide-react";

interface Props {
  /** Si se entrega, el logo es un boton que vuelve a la pantalla principal. */
  onInicio?: () => void;
}

export function Logo({ onInicio }: Props) {
  const contenido = (
    <>
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
        <BookOpen className="size-6" aria-hidden="true" />
      </span>
      <span className="min-w-0 text-xl font-extrabold tracking-tight text-foreground">
        Trámite Fácil
      </span>
    </>
  );

  if (!onInicio) {
    return <div className="flex min-w-0 items-center gap-3">{contenido}</div>;
  }

  return (
    <button
      type="button"
      onClick={onInicio}
      aria-label="Trámite Fácil: empezar de nuevo"
      title="Empezar de nuevo"
      className="-m-1 flex min-w-0 items-center gap-3 rounded-2xl p-1 text-left transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      {contenido}
    </button>
  );
}
