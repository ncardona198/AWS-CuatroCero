import { z } from "zod";

/** Contrato de POST {VITE_API_URL}/api/analizar-documento, ya normalizado para la interfaz. */
export interface Paso {
  numero: number;
  titulo_paso: string;
  explicacion_facil: string;
  /** Cadena vacía cuando el servidor no envía ejemplo. */
  ejemplo: string;
  requiere_respuesta: boolean;
  placeholder: string;
}

export interface Guia {
  titulo_documento: string;
  resumen_facil: string;
  tiempo_estimado: string;
  pasos: Paso[];
}

/** Respuestas del usuario, por posición del paso (0, 1, 2…) una vez ordenados. */
export type Respuestas = Record<string, string>;

const textoOpcional = z.string().nullish().catch(undefined);

const pasoCrudoSchema = z.object({
  numero: z.coerce.number().nullish().catch(undefined),
  titulo_paso: textoOpcional,
  explicacion_facil: textoOpcional,
  ejemplo: textoOpcional,
  requiere_respuesta: z.boolean().nullish().catch(undefined),
  placeholder: textoOpcional,
});

const guiaCrudaSchema = z.object({
  titulo_documento: textoOpcional,
  resumen_facil: textoOpcional,
  tiempo_estimado: textoOpcional,
  pasos: z.array(z.unknown()).nullish().catch(undefined),
});

/**
 * Valida la respuesta del servidor tolerando campos faltantes o mal tipados,
 * y devuelve los pasos ordenados por `numero`.
 * Lanza un error solo si la respuesta no es un objeto.
 */
export function normalizarGuia(dato: unknown): Guia {
  const guia = guiaCrudaSchema.safeParse(dato);
  if (!guia.success) {
    throw new Error("La respuesta no tiene el formato esperado.");
  }

  const pasos: Paso[] = [];
  (guia.data.pasos ?? []).forEach((crudo, indice) => {
    const paso = pasoCrudoSchema.safeParse(crudo);
    if (!paso.success) return;
    const numero = paso.data.numero;
    pasos.push({
      numero: typeof numero === "number" && Number.isFinite(numero) ? numero : indice + 1,
      titulo_paso: paso.data.titulo_paso?.trim() || `Paso ${indice + 1}`,
      explicacion_facil: paso.data.explicacion_facil?.trim() ?? "",
      ejemplo: paso.data.ejemplo?.trim() ?? "",
      requiere_respuesta: paso.data.requiere_respuesta ?? false,
      placeholder: paso.data.placeholder?.trim() ?? "",
    });
  });
  pasos.sort((a, b) => a.numero - b.numero);

  return {
    titulo_documento: guia.data.titulo_documento?.trim() || "Tu documento",
    resumen_facil: guia.data.resumen_facil?.trim() ?? "",
    tiempo_estimado: guia.data.tiempo_estimado?.trim() ?? "",
    pasos,
  };
}
