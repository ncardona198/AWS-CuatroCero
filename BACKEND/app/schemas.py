"""Contrato de datos Backend <-> Frontend (POST /api/analizar-documento)."""

from pydantic import BaseModel, Field


class Paso(BaseModel):
    numero: int = Field(..., ge=1, description="Orden del paso, empezando en 1")
    titulo_paso: str = Field(..., description="Requisito o pregunta corta, en lenguaje ciudadano")
    explicacion_facil: str = Field(..., description="Explicacion simple, sin jerga legal")
    ejemplo: str = Field(..., description="Ejemplo cotidiano que empieza con 'Ejemplo:'")
    requiere_respuesta: bool = Field(..., description="true si el ciudadano debe escribir un dato")
    placeholder: str = Field("", description="Ayuda para el campo de texto; vacio si no requiere respuesta")


class AnalisisDocumento(BaseModel):
    titulo_documento: str
    resumen_facil: str
    tiempo_estimado: str = Field(..., description="Ej: '5 minutos'")
    pasos: list[Paso] = Field(..., min_length=1)
