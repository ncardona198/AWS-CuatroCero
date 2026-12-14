"""Pruebas en modo simulado (no llaman a AWS)."""

import json
import os
from types import SimpleNamespace

os.environ["MODO_SIMULADO"] = "true"

import pymupdf  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.ia import ClienteNovaAPI, schema_contrato  # noqa: E402
from app.config import Settings  # noqa: E402
from app.extraccion import ContenidoDocumento  # noqa: E402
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
    assert "$ref" not in str(schema_contrato())


def _respuesta_openai(texto):
    return SimpleNamespace(choices=[SimpleNamespace(message=SimpleNamespace(content=texto))])


RESPUESTA_MODELO = {
    "titulo_documento": "Tramite X",
    "resumen_facil": "Sirve para algo.",
    "tiempo_estimado": "3 minutos",
    "pasos": [
        {"numero": 7, "titulo_paso": "A", "explicacion_facil": "a", "ejemplo": "Ejemplo: a",
         "requiere_respuesta": False, "placeholder": "no deberia quedar"},
    ],
}


def test_cliente_nova_valida_y_renumera():
    """Simula la respuesta de la API de Nova sin llamarla."""
    cliente = ClienteNovaAPI(Settings(nova_api_key="falsa", modo_simulado=False))
    llamadas = []

    def crear(**kw):
        llamadas.append(kw)
        return _respuesta_openai("```json\n" + json.dumps(RESPUESTA_MODELO) + "\n```")

    cliente.cliente = SimpleNamespace(chat=SimpleNamespace(completions=SimpleNamespace(create=crear)))
    guia = cliente.analizar(ContenidoDocumento(texto="hola", imagenes=[("png", b"x")]))
    assert guia.pasos[0].numero == 1
    assert guia.pasos[0].placeholder == ""
    assert llamadas[0]["model"] == "nova-2-lite-v1"
    assert llamadas[0]["response_format"]["type"] == "json_schema"
    assert llamadas[0]["messages"][1]["content"][0]["type"] == "image_url"


def test_cliente_nova_prueba_otro_formato_si_rechaza_json_schema():
    import httpx
    from openai import BadRequestError

    cliente = ClienteNovaAPI(Settings(nova_api_key="falsa", modo_simulado=False))
    formatos = []

    def crear(**kw):
        rf = kw.get("response_format", {}).get("type", "ninguno")
        formatos.append(rf)
        if rf == "json_schema":
            req = httpx.Request("POST", "https://api.nova.amazon.com/v1/chat/completions")
            raise BadRequestError("no soportado", response=httpx.Response(400, request=req), body=None)
        return _respuesta_openai(json.dumps(RESPUESTA_MODELO))

    cliente.cliente = SimpleNamespace(chat=SimpleNamespace(completions=SimpleNamespace(create=crear)))
    cliente.analizar(ContenidoDocumento(texto="hola"))
    cliente.analizar(ContenidoDocumento(texto="otra vez"))
    assert formatos == ["json_schema", "json_object", "json_object"]  # recuerda el formato que funciono


def test_nova_timeout_devuelve_504():
    import httpx
    from openai import APITimeoutError

    from app.ia import ErrorIA

    cliente = ClienteNovaAPI(Settings(nova_api_key="falsa", modo_simulado=False))

    def crear(**kw):
        assert 0 < kw["timeout"] <= 45  # cada llamada usa solo el tiempo que queda
        raise APITimeoutError(request=httpx.Request("POST", "https://api.nova.amazon.com/v1/chat/completions"))

    cliente.cliente = SimpleNamespace(chat=SimpleNamespace(completions=SimpleNamespace(create=crear)))
    try:
        cliente.analizar(ContenidoDocumento(texto="hola"))
        raise AssertionError("deberia fallar")
    except ErrorIA as exc:
        assert exc.status == 504


def test_no_reintenta_si_no_queda_tiempo(monkeypatch):
    """Si la primera respuesta es invalida y ya no queda tiempo, no se hace una segunda llamada."""
    import app.ia as ia

    cliente = ClienteNovaAPI(Settings(nova_api_key="falsa", modo_simulado=False, ia_tiempo_max_s=45))
    reloj = {"t": 1000.0}
    monkeypatch.setattr(ia.time, "monotonic", lambda: reloj["t"])
    llamadas = []

    def crear(**kw):
        llamadas.append(kw)
        reloj["t"] += 40  # la primera llamada consume 40 de los 45 s
        return _respuesta_openai("esto no es json")

    cliente.cliente = SimpleNamespace(chat=SimpleNamespace(completions=SimpleNamespace(create=crear)))
    try:
        cliente.analizar(ContenidoDocumento(texto="hola"))
        raise AssertionError("deberia fallar")
    except ia.ErrorIA:
        pass
    assert len(llamadas) == 1


def test_cliente_bedrock_se_configura_sin_reintentos_largos():
    from app.ia import ClienteBedrock

    cliente = ClienteBedrock(Settings(ia_proveedor="bedrock", aws_region="us-east-1", ia_tiempo_max_s=45))
    assert cliente.cliente.meta.config.read_timeout == 45


def test_prompt_cubre_los_cuatro_tipos():
    from app.ia import INSTRUCCION_USUARIO, PROMPT_SISTEMA

    for tipo in ("A) TRÁMITE", "B) CONTRATO", "C) CONDICIONES", "D) CONSULTA GENERAL"):
        assert tipo in PROMPT_SISTEMA
    assert "No des consejo legal" in PROMPT_SISTEMA
    assert "consulta general" in INSTRUCCION_USUARIO
