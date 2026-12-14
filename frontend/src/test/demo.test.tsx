import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TramiteFacilApp } from "@/components/TramiteFacilApp";

// Regresión: la app abrió con el modo demostración activado, así que cualquier
// documento subido devolvía la guía de ejemplo y nunca llamaba a la API.
describe("Modo demostración", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("arranca apagado, para que el documento se analice con la IA real", () => {
    render(<TramiteFacilApp />);

    expect(screen.getByRole("switch", { name: /usar datos de ejemplo/i })).not.toBeChecked();
  });

  it("ignora un valor viejo guardado en el navegador", () => {
    window.localStorage.setItem("tramite-facil:demo", "true");

    render(<TramiteFacilApp />);

    expect(screen.getByRole("switch", { name: /usar datos de ejemplo/i })).not.toBeChecked();
  });

  it("envía el texto a la API en vez de devolver la guía de ejemplo", async () => {
    vi.stubEnv("VITE_API_URL", "https://api.test");
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          titulo_documento: "Renovar licencia de conducir",
          resumen_facil: "Es el trámite para renovar tu licencia.",
          tiempo_estimado: "5 minutos",
          pasos: [],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    render(<TramiteFacilApp />);
    fireEvent.change(screen.getByPlaceholderText(/pega aquí el texto/i), {
      target: { value: "Quiero renovar mi licencia de conducir" },
    });
    fireEvent.click(screen.getByRole("button", { name: /analizar documento/i }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe("https://api.test/api/analizar-documento");
  });
});
