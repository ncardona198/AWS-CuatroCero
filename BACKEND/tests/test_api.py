"""Pruebas en modo simulado (no llaman a AWS)."""

import os

os.environ["MODO_SIMULADO"] = "true"

import pymupdf  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.ia import _schema_herramienta  # noqa: E402
from app.main import app  # noqa: E402

cliente = TestClient(app)


def test_salud():
    r = cliente.get("/api/salud")
    assert r.status_code == 200
    assert r.json()["modo_simulado"] is True


def test_texto_devuelve_contrato():
    r = cliente.post("/api/analizar-documento", data={"texto": "Requisitos para la beca: DNI, SISFOH..."})
    assert r.status_code == 200
    cuerpo = r.json()
    assert set(cuerpo) == {"titulo_documento", "resumen_facil", "tiempo_estimado", "pasos"}
    assert set(cuerpo["pasos"][0]) == {
        "numero", "titulo_paso", "explicacion_facil", "ejemplo", "requiere_respuesta", "placeholder",
    }


def test_pdf_con_texto():
    doc = pymupdf.open()
    doc.new_page().insert_text((72, 72), "Bases de la convocatoria de becas. " * 20)
    r = cliente.post(
        "/api/analizar-documento",
        files={"archivo": ("tramite.pdf", doc.tobytes(), "application/pdf")},
    )
    assert r.status_code == 200


def test_sin_entrada_da_400():
    assert cliente.post("/api/analizar-documento").status_code == 400


def test_formato_no_soportado_da_422():
    r = cliente.post(
        "/api/analizar-documento",
        files={"archivo": ("a.zip", b"PK..", "application/zip")},
    )
    assert r.status_code == 422


def test_schema_sin_referencias():
    assert "$ref" not in str(_schema_herramienta())
