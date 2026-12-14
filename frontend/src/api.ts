import { normalizarGuia, type Guia } from "./types";

// Lambda (y su Function URL) acepta como maximo 6 MB por peticion: 5 MB deja margen al multipart.
export const TAMANO_MAXIMO_BYTES = 5 * 1024 * 1024;
export const TIPOS_PERMITIDOS = ["application/pdf", "image/png", "image/jpeg"] as const;
export const EXTENSIONES_PERMITIDAS = ".pdf,.png,.jpg,.jpeg";
const TIEMPO_LIMITE_MS = 60_000;

export type TipoErrorAnalisis = "config" | "cancelado" | "tiempo" | "red" | "servidor" | "formato";

export class ErrorAnalisis extends Error {
  tipo: TipoErrorAnalisis;
  constructor(tipo: TipoErrorAnalisis, mensaje: string) {
    super(mensaje);
    this.name = "ErrorAnalisis";
    this.tipo = tipo;
  }
}

/** Devuelve un mensaje de error para el usuario, o null si el archivo es válido. */
export function validarArchivo(archivo: { name: string; type: string; size: number }): string | null {
  const extensionValida = /\.(pdf|png|jpe?g)$/i.test(archivo.name);
  const tipoValido = (TIPOS_PERMITIDOS as readonly string[]).includes(archivo.type);
  if (!tipoValido && !(archivo.type === "" && extensionValida)) {
    return "Ese tipo de archivo no sirve. Sube un PDF, PNG o JPG.";
  }
  if (archivo.size > TAMANO_MAXIMO_BYTES) {
    return "El archivo pesa más de 5 MB. Prueba con uno más liviano o pega el texto.";
  }
  return null;
}

export function urlBase(): string {
  const valor: unknown = import.meta.env["VITE_API_URL"];
  return typeof valor === "string" ? valor.trim().replace(/\/+$/, "") : "";
}

interface Solicitud {
  archivo: File | null;
  texto: string;
  signal?: AbortSignal;
}

/** Envía el documento a POST {VITE_API_URL}/api/analizar-documento y devuelve la guía validada. */
export async function analizarDocumento({ archivo, texto, signal }: Solicitud): Promise<Guia> {
  const base = urlBase();
  if (!base) {
    throw new ErrorAnalisis(
      "config",
      "Todavía no está configurado el servidor de análisis. Mientras tanto, puedes usar el ejemplo.",
    );
  }

  const cuerpo = new FormData();
  if (archivo) cuerpo.append("archivo", archivo);
  if (texto.trim()) cuerpo.append("texto", texto.trim());

  const control = new AbortController();
  let vencio = false;
  const reloj = setTimeout(() => {
    vencio = true;
    control.abort();
  }, TIEMPO_LIMITE_MS);
  const alCancelar = () => control.abort();
  if (signal?.aborted) control.abort();
  signal?.addEventListener("abort", alCancelar);

  let respuesta: Response;
  try {
    respuesta = await fetch(`${base}/api/analizar-documento`, {
      method: "POST",
      body: cuerpo,
      signal: control.signal,
    });
  } catch {
    if (vencio) {
      throw new ErrorAnalisis("tiempo", "El servidor tardó demasiado en responder.");
    }
    if (signal?.aborted) {
      throw new ErrorAnalisis("cancelado", "Análisis cancelado.");
    }
    throw new ErrorAnalisis(
      "red",
      "No pudimos conectarnos al servidor. Revisa tu conexión a internet.",
    );
  } finally {
    clearTimeout(reloj);
    signal?.removeEventListener("abort", alCancelar);
  }

  if (!respuesta.ok) {
    throw new ErrorAnalisis("servidor", `El servidor respondió con un error (código ${respuesta.status}).`);
  }

  try {
    return normalizarGuia(await respuesta.json());
  } catch {
    throw new ErrorAnalisis("formato", "La respuesta del servidor no tiene el formato esperado.");
  }
}
