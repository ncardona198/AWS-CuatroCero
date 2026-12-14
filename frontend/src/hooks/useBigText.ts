import { useCallback, useEffect, useState } from "react";
import { CLAVES, guardar, leer } from "@/lib/storage";

export const NIVELES_LETRA = [100, 125, 150] as const;

/**
 * Letra grande en 3 niveles. Aplica data-letra en <html>; como toda la interfaz
 * está en rem, texto, botones y espaciados crecen juntos.
 */
export function useBigText() {
  const [nivel, setNivel] = useState(0);
  const [cargado, setCargado] = useState(false);

  useEffect(() => {
    const guardado = leer<number>("local", CLAVES.letra);
    if (guardado === 1 || guardado === 2) setNivel(guardado);
    setCargado(true);
  }, []);

  useEffect(() => {
    if (!cargado) return;
    document.documentElement.setAttribute("data-letra", String(NIVELES_LETRA[nivel] ?? 100));
    guardar("local", CLAVES.letra, nivel);
  }, [nivel, cargado]);

  const ciclar = useCallback(() => setNivel((n) => (n + 1) % NIVELES_LETRA.length), []);

  return { nivel, porcentaje: NIVELES_LETRA[nivel] ?? 100, ciclar };
}
