import { describe, expect, it } from "vitest";
import { TAMANO_MAXIMO_BYTES, validarArchivo } from "@/api";
import { construirTextoResumen } from "@/lib/resumen";
import { RESPUESTA_EJEMPLO } from "@/mock";
import { normalizarGuia } from "@/types";

describe("contrato de datos", () => {
  it("ordena los pasos por numero", () => {
    const guia = normalizarGuia({
      pasos: [
        { numero: 3, titulo_paso: "C" },
        { numero: 1, titulo_paso: "A" },
        { numero: 2, titulo_paso: "B" },
      ],
    });
    expect(guia.pasos.map((p) => p.titulo_paso)).toEqual(["A", "B", "C"]);
  });

  it("tolera campos faltantes o mal tipados", () => {
    const guia = normalizarGuia({ titulo_documento: 42, pasos: [{ numero: 1 }, "basura", null] });
    expect(guia.titulo_documento).toBe("Tu documento");
    expect(guia.pasos).toHaveLength(1);
    expect(guia.pasos[0]).toMatchObject({ ejemplo: "", requiere_respuesta: false, placeholder: "" });
  });

  it("acepta una guía sin pasos", () => {
    expect(normalizarGuia({ titulo_documento: "X" }).pasos).toEqual([]);
    expect(normalizarGuia({ pasos: [] }).pasos).toEqual([]);
  });

  it("rechaza respuestas que no son un objeto", () => {
    expect(() => normalizarGuia("hola")).toThrow();
  });
});

describe("validación de archivos", () => {
  it("acepta PDF, PNG y JPG de hasta 10 MB", () => {
    expect(validarArchivo({ name: "a.pdf", type: "application/pdf", size: TAMANO_MAXIMO_BYTES })).toBeNull();
    expect(validarArchivo({ name: "a.png", type: "image/png", size: 10 })).toBeNull();
    expect(validarArchivo({ name: "a.jpg", type: "image/jpeg", size: 10 })).toBeNull();
  });

  it("rechaza archivos de más de 10 MB", () => {
    expect(
      validarArchivo({ name: "a.pdf", type: "application/pdf", size: TAMANO_MAXIMO_BYTES + 1 }),
    ).not.toBeNull();
  });

  it("rechaza otros tipos de archivo", () => {
    expect(validarArchivo({ name: "a.docx", type: "application/msword", size: 10 })).not.toBeNull();
  });
});

describe("hoja resumen", () => {
  it("marca como Sin completar los pasos con respuesta pendiente", () => {
    const guia = normalizarGuia(RESPUESTA_EJEMPLO);
    const texto = construirTextoResumen(guia, { "0": "Sí, en Comas" }, "12 de diciembre de 2026");
    expect(texto).toContain("Respuesta: Sí, en Comas");
    expect(texto).toContain("Respuesta: Sin completar");
    expect(texto).toContain("Solicitud de Beca o Apoyo Económico");
  });
});
