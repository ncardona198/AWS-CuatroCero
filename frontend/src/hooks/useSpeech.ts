import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Lectura en voz alta con la Web Speech API (es-ES, velocidad 0.95).
 * `soportado` es null hasta comprobarlo en el navegador.
 * La voz se detiene con Esc y al desmontar.
 */
export function useSpeech() {
  const [soportado, setSoportado] = useState<boolean | null>(null);
  const [hablando, setHablando] = useState(false);
  const actual = useRef<SpeechSynthesisUtterance | null>(null);

  const detener = useCallback(() => {
    actual.current = null;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setHablando(false);
  }, []);

  const hablar = useCallback((texto: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (!("SpeechSynthesisUtterance" in window) || !texto.trim()) return;
    const sintesis = window.speechSynthesis;
    sintesis.cancel();

    const frase = new SpeechSynthesisUtterance(texto);
    frase.lang = "es-ES";
    frase.rate = 0.95;
    const voces = sintesis.getVoices();
    const voz =
      voces.find((v) => v.lang === "es-ES") ?? voces.find((v) => v.lang.toLowerCase().startsWith("es"));
    if (voz) frase.voice = voz;

    const terminar = () => {
      if (actual.current === frase) {
        actual.current = null;
        setHablando(false);
      }
    };
    frase.onend = terminar;
    frase.onerror = terminar;

    actual.current = frase;
    setHablando(true);
    sintesis.speak(frase);
  }, []);

  useEffect(() => {
    const hay = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
    setSoportado(hay);
    if (!hay) return;

    // Algunas voces cargan tarde; pedirlas pronto las deja listas.
    window.speechSynthesis.getVoices();

    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape") detener();
    };
    window.addEventListener("keydown", alTeclear);
    window.addEventListener("pagehide", detener);
    return () => {
      window.removeEventListener("keydown", alTeclear);
      window.removeEventListener("pagehide", detener);
      actual.current = null;
      window.speechSynthesis.cancel();
    };
  }, [detener]);

  return { soportado, hablando, hablar, detener };
}
