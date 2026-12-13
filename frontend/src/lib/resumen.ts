import type { Guia, Paso, Respuestas } from "@/types";

export const SIN_COMPLETAR = "Sin completar";
export const SIN_RESPUESTA_NECESARIA = "No necesita respuesta escrita";

/** Quita el prefijo "Ejemplo:" porque la caja ya lleva ese título. */
export function limpiarEjemplo(ejemplo: string): string {
  return ejemplo.replace(/^\s*ejemplo\s*:\s*/i, "").trim();
}

export function respuestaDelPaso(paso: Paso, posicion: number, respuestas: Respuestas): string {
  const valor = respuestas[String(posicion)]?.trim();
  if (valor) return valor;
  return paso.requiere_respuesta ? SIN_COMPLETAR : SIN_RESPUESTA_NECESARIA;
}

/** Texto que se lee en voz alta para un paso. */
export function textoDelPaso(paso: Paso, posicion: number, total: number): string {
  return [
    `Paso ${posicion + 1} de ${total}.`,
    paso.titulo_paso,
    paso.explicacion_facil,
    paso.ejemplo ? `Ejemplo cotidiano: ${limpiarEjemplo(paso.ejemplo)}` : "",
  ]
    .filter(Boolean)
    .join(" ");
}

/** Hoja resumen en texto plano, para copiar o leer en voz alta. */
export function construirTextoResumen(guia: Guia, respuestas: Respuestas, fecha: string): string {
  const lineas = [`HOJA RESUMEN: ${guia.titulo_documento}`, `Fecha: ${fecha}`];
  if (guia.resumen_facil) lineas.push("", guia.resumen_facil);
  guia.pasos.forEach((paso, i) => {
    lineas.push("", `Paso ${i + 1}: ${paso.titulo_paso}`, `Respuesta: ${respuestaDelPaso(paso, i, respuestas)}`);
  });
  return lineas.join("\n");
}
