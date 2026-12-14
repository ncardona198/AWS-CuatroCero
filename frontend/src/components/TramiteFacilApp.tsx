import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Info, X } from "lucide-react";
import { ErrorAnalisis, analizarDocumento } from "@/api";
import { ActionBar } from "@/components/ActionBar";
import { GuideScreen } from "@/components/GuideScreen";
import { Logo } from "@/components/Logo";
import { AnalyzingScreen, ErrorScreen } from "@/components/StatusScreens";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { SummaryScreen } from "@/components/SummaryScreen";
import { UploadScreen } from "@/components/UploadScreen";
import { useBigText } from "@/hooks/useBigText";
import { useSpeech } from "@/hooks/useSpeech";
import { construirTextoResumen, textoDelPaso } from "@/lib/resumen";
import { CLAVES, borrar, guardar, leer } from "@/lib/storage";
import { RESPUESTA_EJEMPLO } from "@/mock";
import { normalizarGuia, type Guia, type Respuestas } from "@/types";

type Pantalla = "inicio" | "analizando" | "guia" | "resumen" | "error";

const ESPERA_DEMO_MS = 3200;

export function TramiteFacilApp() {
  const [pantalla, setPantalla] = useState<Pantalla>("inicio");
  const [guia, setGuia] = useState<Guia | null>(null);
  const [indice, setIndice] = useState(0);
  const [respuestas, setRespuestas] = useState<Respuestas>({});
  const [archivo, setArchivo] = useState<File | null>(null);
  const [texto, setTexto] = useState("");
  const [demo, setDemo] = useState(false);
  const [autoLeer, setAutoLeer] = useState(false);
  const [detalleError, setDetalleError] = useState("");
  const [listo, setListo] = useState(false);
  const [aviso, setAviso] = useState<{ titulo: string; detalle: string } | null>(null);
  const [confirmarReinicio, setConfirmarReinicio] = useState(false);
  const relojAviso = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Aviso suave y temporal: informa sin bloquear.
  const avisar = useCallback((titulo: string, detalle = "") => {
    if (relojAviso.current) clearTimeout(relojAviso.current);
    setAviso({ titulo, detalle });
    relojAviso.current = setTimeout(() => setAviso(null), 7000);
  }, []);
  useEffect(
    () => () => {
      if (relojAviso.current) clearTimeout(relojAviso.current);
    },
    [],
  );

  const control = useRef<AbortController | null>(null);
  const reloj = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { soportado, hablando, hablar, detener } = useSpeech();
  const letra = useBigText();

  const fecha = useMemo(
    () =>
      listo
        ? new Date().toLocaleDateString("es-PE", { day: "numeric", month: "long", year: "numeric" })
        : "",
    [listo],
  );

  // Recupera preferencias, respuestas y la última guía de esta pestaña.
  // El modo demostración no se recuerda a propósito: cada visita empieza usando
  // la IA real, y quien quiera la guía de muestra tiene el botón "Probar con un ejemplo".
  useEffect(() => {
    if (leer<boolean>("local", CLAVES.autoLeer) === true) setAutoLeer(true);
    const guardada = leer<unknown>("session", CLAVES.guia);
    if (guardada) {
      try {
        const recuperada = normalizarGuia(guardada);
        const posicion = leer<number>("session", CLAVES.indice) ?? 0;
        setGuia(recuperada);
        setRespuestas(leer<Respuestas>("local", CLAVES.respuestas) ?? {});
        setIndice(Math.min(Math.max(0, posicion), Math.max(0, recuperada.pasos.length - 1)));
        setPantalla(leer<string>("session", CLAVES.pantalla) === "resumen" ? "resumen" : "guia");
      } catch {
        borrar("session", CLAVES.guia);
      }
    }
    setListo(true);
  }, []);

  useEffect(() => {
    if (!listo) return;
    guardar("local", CLAVES.autoLeer, autoLeer);
    guardar("local", CLAVES.respuestas, respuestas);
    if (guia) {
      guardar("session", CLAVES.guia, guia);
      guardar("session", CLAVES.indice, indice);
      guardar("session", CLAVES.pantalla, pantalla === "resumen" ? "resumen" : "guia");
    } else {
      borrar("session", CLAVES.guia);
      borrar("session", CLAVES.indice);
      borrar("session", CLAVES.pantalla);
    }
  }, [listo, autoLeer, respuestas, guia, indice, pantalla]);

  const pasoActual = guia?.pasos[indice];
  const totalPasos = guia?.pasos.length ?? 0;

  const textoParaLeer = useMemo(() => {
    switch (pantalla) {
      case "inicio":
        return "Trámite Fácil. Entiende tu trámite en minutos. Sube tu documento en PDF o imagen, o pega el texto, y te lo explicamos paso a paso con palabras sencillas.";
      case "analizando":
        return "Estamos preparando tu guía. Esto toma solo unos segundos.";
      case "error":
        return `No pudimos analizar el documento. ${detalleError}`;
      case "resumen":
        return guia ? construirTextoResumen(guia, respuestas, fecha) : "";
      case "guia":
        if (!guia) return "";
        if (!pasoActual) {
          return `${guia.titulo_documento}. No encontramos pasos en este documento.`;
        }
        return textoDelPaso(pasoActual, indice, totalPasos);
    }
  }, [pantalla, guia, pasoActual, indice, totalPasos, respuestas, fecha, detalleError]);

  // La voz se corta al cambiar de paso o de pantalla; la lectura automática es opcional.
  const textoPaso =
    pantalla === "guia" && pasoActual ? textoDelPaso(pasoActual, indice, totalPasos) : "";
  useEffect(() => {
    detener();
    if (autoLeer && textoPaso) hablar(textoPaso);
  }, [pantalla, indice, autoLeer, textoPaso, detener, hablar]);

  // El foco pasa al título de la pantalla o del paso nuevo (no en la primera carga).
  const primeraVez = useRef(true);
  const pantallaPrevia = useRef<Pantalla>("inicio");
  useEffect(() => {
    if (primeraVez.current) {
      primeraVez.current = false;
      return;
    }
    const cambioDePantalla = pantallaPrevia.current !== pantalla;
    pantallaPrevia.current = pantalla;
    const id = !cambioDePantalla && pantalla === "guia" ? "titulo-paso" : "titulo-pantalla";
    document.getElementById(id)?.focus();
    window.scrollTo({ top: 0 });
  }, [pantalla, indice]);

  const limpiarEspera = useCallback(() => {
    control.current?.abort();
    control.current = null;
    if (reloj.current) clearTimeout(reloj.current);
    reloj.current = null;
  }, []);

  useEffect(() => limpiarEspera, [limpiarEspera]);

  const abrirGuia = useCallback((nueva: Guia) => {
    setGuia(nueva);
    setRespuestas({});
    setIndice(0);
    setPantalla("guia");
  }, []);

  const usarEjemplo = useCallback(() => {
    limpiarEspera();
    abrirGuia(normalizarGuia(RESPUESTA_EJEMPLO));
  }, [abrirGuia, limpiarEspera]);

  const analizar = useCallback(() => {
    limpiarEspera();
    setPantalla("analizando");

    if (demo) {
      reloj.current = setTimeout(() => {
        reloj.current = null;
        abrirGuia(normalizarGuia(RESPUESTA_EJEMPLO));
      }, ESPERA_DEMO_MS);
      return;
    }

    const cancelador = new AbortController();
    control.current = cancelador;
    analizarDocumento({ archivo, texto, signal: cancelador.signal })
      .then((resultado) => {
        if (cancelador.signal.aborted) return;
        control.current = null;
        abrirGuia(resultado);
      })
      .catch((error: unknown) => {
        if (cancelador.signal.aborted) return;
        control.current = null;
        setDetalleError(
          error instanceof ErrorAnalisis
            ? error.message
            : "Ocurrió un problema inesperado. Inténtalo de nuevo en un momento.",
        );
        setPantalla("error");
      });
  }, [abrirGuia, archivo, demo, limpiarEspera, texto]);

  const volverAlInicio = useCallback(() => {
    limpiarEspera();
    setPantalla("inicio");
  }, [limpiarEspera]);

  const empezarDeNuevo = useCallback(() => {
    limpiarEspera();
    detener();
    setConfirmarReinicio(false);
    setGuia(null);
    setRespuestas({});
    setIndice(0);
    setArchivo(null);
    setTexto("");
    setPantalla("inicio");
    window.scrollTo({ top: 0 });
  }, [limpiarEspera, detener]);

  // Desde el logo o la barra de ayudas. Si hay una guía en curso, se pide confirmación
  // para no perder las respuestas por un toque accidental.
  const hayAlgoQueBorrar =
    Boolean(guia) || Boolean(archivo) || texto.trim().length > 0 || pantalla !== "inicio";
  const pedirReinicio = useCallback(() => {
    if (guia) setConfirmarReinicio(true);
    else empezarDeNuevo();
  }, [guia, empezarDeNuevo]);

  const siguiente = useCallback(() => {
    if (!guia || !pasoActual) return;
    // Aviso suave: nunca se bloquea el avance por una respuesta vacía.
    if (pasoActual.requiere_respuesta && !respuestas[String(indice)]?.trim()) {
      avisar(
        `Dejaste el paso ${indice + 1} sin respuesta`,
        "No pasa nada: puedes volver y completarlo cuando quieras.",
      );
    }
    if (indice >= guia.pasos.length - 1) setPantalla("resumen");
    else setIndice(indice + 1);
  }, [guia, pasoActual, respuestas, indice, avisar]);

  const alternarVoz = useCallback(() => {
    if (hablando) detener();
    else hablar(textoParaLeer);
  }, [hablando, detener, hablar, textoParaLeer]);

  const anuncio =
    pantalla === "guia" && pasoActual
      ? `Paso ${indice + 1} de ${totalPasos}: ${pasoActual.titulo_paso}`
      : pantalla === "resumen"
        ? "Hoja resumen lista"
        : "";

  return (
    <div className="min-h-screen bg-background">
      <a
        href="#contenido"
        className="sr-only rounded-xl bg-card px-4 py-3 font-semibold text-foreground focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50"
      >
        Saltar al contenido
      </a>

      <header className="border-b border-border bg-card print:hidden">
        <div className="mx-auto flex max-w-[86rem] flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-3 sm:px-6">
          <Logo onInicio={pedirReinicio} />
          <p className="hidden text-base text-muted-foreground sm:block">
            Tu trámite, explicado en simple
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-[86rem] px-4 pt-6 pb-40 sm:px-6 sm:pt-10 xl:grid xl:grid-cols-[minmax(0,1fr)_clamp(11rem,17vw,14rem)] xl:gap-8 xl:pb-16 print:block print:p-0">
        <main id="contenido" className="min-w-0">
          {pantalla === "inicio" && (
            <UploadScreen
              archivo={archivo}
              onArchivo={setArchivo}
              texto={texto}
              onTexto={setTexto}
              demo={demo}
              onDemo={setDemo}
              onAnalizar={analizar}
              onEjemplo={usarEjemplo}
            />
          )}
          {pantalla === "analizando" && <AnalyzingScreen onCancelar={volverAlInicio} />}
          {pantalla === "error" && (
            <ErrorScreen
              detalle={detalleError}
              onReintentar={analizar}
              onEjemplo={usarEjemplo}
              onVolver={volverAlInicio}
            />
          )}
          {pantalla === "guia" && guia && (
            <GuideScreen
              guia={guia}
              indice={indice}
              respuestas={respuestas}
              onRespuesta={(posicion, valor) =>
                setRespuestas((previas) => ({ ...previas, [String(posicion)]: valor }))
              }
              onIr={setIndice}
              onAnterior={() => setIndice((i) => Math.max(0, i - 1))}
              onSiguiente={siguiente}
              onVolverInicio={empezarDeNuevo}
              autoLeer={autoLeer}
              onAutoLeer={setAutoLeer}
              vozSoportada={soportado}
            />
          )}
          {pantalla === "resumen" && guia && (
            <SummaryScreen
              guia={guia}
              respuestas={respuestas}
              fecha={fecha}
              hablando={hablando}
              vozSoportada={soportado}
              onEscuchar={alternarVoz}
              onReiniciar={empezarDeNuevo}
              onAviso={avisar}
            />
          )}
        </main>

        <ActionBar
          vozSoportada={soportado}
          hablando={hablando}
          onEscuchar={alternarVoz}
          porcentajeLetra={letra.porcentaje}
          onLetra={letra.ciclar}
          enResumen={pantalla === "resumen"}
          resumenDisponible={Boolean(guia && guia.pasos.length > 0)}
          onResumen={() => setPantalla(pantalla === "resumen" ? "guia" : "resumen")}
          puedeReiniciar={hayAlgoQueBorrar}
          onReiniciar={pedirReinicio}
        />
      </div>

      <p aria-live="polite" className="sr-only">
        {anuncio}
      </p>

      <AlertDialog open={confirmarReinicio} onOpenChange={setConfirmarReinicio}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl">¿Empezar de nuevo?</AlertDialogTitle>
            <AlertDialogDescription className="text-lg">
              Se borrarán la guía actual y las respuestas que escribiste. Podrás subir otro
              documento.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-12 text-lg">No, seguir aquí</AlertDialogCancel>
            <AlertDialogAction className="min-h-12 text-lg" onClick={empezarDeNuevo}>
              Sí, empezar de nuevo
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-3 top-3 z-50 flex justify-center print:hidden"
      >
        {aviso && (
          <div className="tarjeta pointer-events-auto flex w-full max-w-lg items-start gap-3 py-2 pr-2 pl-4">
            <Info className="mt-3.5 size-5 shrink-0 text-primary" aria-hidden="true" />
            <div className="min-w-0 flex-1 py-2.5 text-base leading-snug">
              <p className="font-bold text-foreground">{aviso.titulo}</p>
              {aviso.detalle && <p className="mt-1 text-muted-foreground">{aviso.detalle}</p>}
            </div>
            <button
              type="button"
              onClick={() => setAviso(null)}
              className="flex size-14 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:bg-accent"
            >
              <X className="size-5" aria-hidden="true" />
              <span className="sr-only">Cerrar aviso</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
