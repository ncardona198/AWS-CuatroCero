/** Lectura y escritura tolerantes: el almacenamiento puede estar bloqueado o lleno. */
type Tipo = "local" | "session";

function almacen(tipo: Tipo): Storage | null {
  try {
    return tipo === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

export function leer<T>(tipo: Tipo, clave: string): T | null {
  try {
    const valor = almacen(tipo)?.getItem(clave);
    return valor == null ? null : (JSON.parse(valor) as T);
  } catch {
    return null;
  }
}

export function guardar(tipo: Tipo, clave: string, valor: unknown): void {
  try {
    almacen(tipo)?.setItem(clave, JSON.stringify(valor));
  } catch {
    /* sin espacio o bloqueado: la app sigue funcionando sin persistir */
  }
}

export function borrar(tipo: Tipo, clave: string): void {
  try {
    almacen(tipo)?.removeItem(clave);
  } catch {
    /* nada que hacer */
  }
}

export const CLAVES = {
  letra: "tramite-facil:letra",
  respuestas: "tramite-facil:respuestas",
  demo: "tramite-facil:demo",
  autoLeer: "tramite-facil:auto-leer",
  guia: "tramite-facil:guia",
  indice: "tramite-facil:indice",
  pantalla: "tramite-facil:pantalla",
} as const;
