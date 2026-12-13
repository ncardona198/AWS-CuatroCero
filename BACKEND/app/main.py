"""API del asistente de tramites accesibles - equipo CuatroCero."""

import logging

from fastapi import Depends, FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from . import extraccion
from .config import Settings, get_settings
from .ia import RESPUESTA_SIMULADA, ClienteIA, ErrorIA, crear_cliente
from .schemas import AnalisisDocumento

logging.basicConfig(level=logging.INFO)
log = logging.getLogger("cuatrocero")

settings = get_settings()
app = FastAPI(
    title="CuatroCero - Asistente de tramites accesibles",
    description="Convierte tramites y documentos burocraticos en guias paso a paso en lenguaje ciudadano.",
    version="0.2.0",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.cors_origenes.split(",")],
    allow_methods=["*"],
    allow_headers=["*"],
)

_cliente: ClienteIA | None = None


def get_cliente(s: Settings = Depends(get_settings)) -> ClienteIA | None:
    global _cliente
    if s.modo_simulado:
        return None
    if _cliente is None:
        try:
            _cliente = crear_cliente(s)
        except ErrorIA as exc:
            raise HTTPException(exc.status, str(exc)) from exc
    return _cliente


@app.get("/api/salud")
def salud(s: Settings = Depends(get_settings)) -> dict:
    modelo = s.nova_modelo if s.ia_proveedor == "nova_api" else s.bedrock_model_id
    return {"estado": "ok", "proveedor": s.ia_proveedor, "modelo": modelo, "modo_simulado": s.modo_simulado}


@app.post("/api/analizar-documento", response_model=AnalisisDocumento)
async def analizar_documento(
    archivo: UploadFile | None = File(None, description="PDF o imagen (PNG/JPG/WEBP) del tramite"),
    texto: str | None = Form(None, description="Texto pegado por el usuario"),
    s: Settings = Depends(get_settings),
    cliente: ClienteIA | None = Depends(get_cliente),
) -> AnalisisDocumento:
    """Recibe un archivo **o** un texto (multipart/form-data) y devuelve la guia paso a paso."""
    try:
        if archivo is not None and archivo.filename:
            datos = await archivo.read()
            if len(datos) > s.max_mb_archivo * 1024 * 1024:
                raise HTTPException(413, f"El archivo supera los {s.max_mb_archivo} MB.")
            contenido = extraccion.desde_archivo(
                datos, archivo.content_type or "", archivo.filename,
                s.max_caracteres_texto, s.max_paginas_como_imagen,
            )
        elif texto and texto.strip():
            contenido = extraccion.desde_texto(texto, s.max_caracteres_texto)
        else:
            raise HTTPException(400, "Envia un archivo (campo 'archivo') o un texto (campo 'texto').")
    except extraccion.EntradaInvalida as exc:
        raise HTTPException(422, str(exc)) from exc

    if cliente is None:  # modo simulado
        return RESPUESTA_SIMULADA

    try:
        return cliente.analizar(contenido)
    except ErrorIA as exc:
        log.error("Fallo al analizar: %s", exc)
        raise HTTPException(exc.status, str(exc)) from exc
