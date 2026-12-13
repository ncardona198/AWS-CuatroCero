"""Llamada a Amazon Nova Lite (Bedrock, API Converse) con salida JSON estricta.

Se obliga al modelo a "usar una herramienta" cuyo inputSchema es el contrato JSON;
asi la respuesta llega como un objeto estructurado y se valida con Pydantic.
"""

import json
import logging
import re

import boto3
from botocore.config import Config
from pydantic import ValidationError

from .config import Settings
from .extraccion import ContenidoDocumento
from .schemas import AnalisisDocumento

log = logging.getLogger(__name__)

NOMBRE_HERRAMIENTA = "entregar_guia_tramite"

PROMPT_SISTEMA = """Eres un asistente que traduce tramites del Estado y documentos burocraticos a lenguaje ciudadano.
Tu publico: personas mayores, personas con baja alfabetizacion o con discapacidad visual.

Reglas:
- Escribe en espanol simple, frases cortas, sin jerga legal. Si debes usar un termino oficial (ej. SISFOH, DNI, Anexo), explicalo.
- "resumen_facil": 2 o 3 frases que digan para que sirve el documento y que le piden a la persona.
- "pasos": lista ordenada de requisitos o preguntas, UNO por paso, en el orden en que la persona los haria.
- Cada "ejemplo" empieza con "Ejemplo:" y usa una situacion cotidiana.
- "requiere_respuesta" es true solo si la persona debe escribir un dato propio; en ese caso da un "placeholder" util. Si es false, "placeholder" es "".
- "tiempo_estimado" es una estimacion realista para completar la guia (ej. "5 minutos").
- No inventes requisitos que no esten en el documento. Si algo no esta claro, dilo en la explicacion.
- Responde SIEMPRE llamando a la herramienta "entregar_guia_tramite"."""


def _schema_herramienta() -> dict:
    """JSON Schema plano (sin $ref) a partir del modelo Pydantic."""
    schema = AnalisisDocumento.model_json_schema()
    defs = schema.pop("$defs", {})

    def resolver(nodo):
        if isinstance(nodo, dict):
            if "$ref" in nodo:
                return resolver(defs[nodo["$ref"].split("/")[-1]])
            return {k: resolver(v) for k, v in nodo.items() if k != "title"}
        if isinstance(nodo, list):
            return [resolver(v) for v in nodo]
        return nodo

    return resolver(schema)


class ErrorIA(RuntimeError):
    """El modelo no respondio o no devolvio un JSON valido."""


class ClienteNova:
    def __init__(self, settings: Settings):
        self.s = settings
        sesion = boto3.Session(profile_name=settings.aws_profile, region_name=settings.aws_region)
        self.cliente = sesion.client(
            "bedrock-runtime", config=Config(read_timeout=120, retries={"max_attempts": 3, "mode": "adaptive"})
        )

    def _mensaje_usuario(self, contenido: ContenidoDocumento) -> list[dict]:
        bloques: list[dict] = []
        for formato, datos in contenido.imagenes:
            bloques.append({"image": {"format": formato, "source": {"bytes": datos}}})
        texto = contenido.texto.strip()
        if texto:
            bloques.append({"text": f"Documento del tramite:\n<documento>\n{texto}\n</documento>"})
        bloques.append({"text": "Convierte este documento en una guia paso a paso en lenguaje ciudadano."})
        return [{"role": "user", "content": bloques}]

    def _llamar(self, mensajes: list[dict]) -> dict:
        respuesta = self.cliente.converse(
            modelId=self.s.bedrock_model_id,
            system=[{"text": PROMPT_SISTEMA}],
            messages=mensajes,
            inferenceConfig={"maxTokens": self.s.max_tokens, "temperature": self.s.temperature},
            toolConfig={
                "tools": [
                    {
                        "toolSpec": {
                            "name": NOMBRE_HERRAMIENTA,
                            "description": "Entrega la guia del tramite en el formato exacto que usa la aplicacion.",
                            "inputSchema": {"json": _schema_herramienta()},
                        }
                    }
                ],
                "toolChoice": {"tool": {"name": NOMBRE_HERRAMIENTA}},
            },
        )
        bloques = respuesta["output"]["message"]["content"]
        for bloque in bloques:
            if "toolUse" in bloque:
                return bloque["toolUse"]["input"]
        # Respaldo: si el modelo respondio en texto, se busca el JSON dentro
        texto = "".join(b.get("text", "") for b in bloques)
        coincidencia = re.search(r"\{.*\}", texto, re.DOTALL)
        if not coincidencia:
            raise ErrorIA("El modelo no devolvio la guia en formato JSON.")
        return json.loads(coincidencia.group(0))

    def analizar(self, contenido: ContenidoDocumento) -> AnalisisDocumento:
        mensajes = self._mensaje_usuario(contenido)
        ultimo_error: Exception | None = None
        for intento in range(2):  # un reintento si el JSON no cumple el contrato
            try:
                datos = self._llamar(mensajes)
                analisis = AnalisisDocumento.model_validate(datos)
                # Se normaliza la numeracion por si el modelo se salta numeros
                for i, paso in enumerate(analisis.pasos, start=1):
                    paso.numero = i
                    if not paso.requiere_respuesta:
                        paso.placeholder = ""
                return analisis
            except (ValidationError, json.JSONDecodeError, ErrorIA) as exc:
                log.warning("Respuesta invalida del modelo (intento %s): %s", intento + 1, exc)
                ultimo_error = exc
        raise ErrorIA(f"No se pudo obtener una guia valida del modelo: {ultimo_error}")


RESPUESTA_SIMULADA = AnalisisDocumento.model_validate(
    {
        "titulo_documento": "Solicitud de Beca o Apoyo Economico",
        "resumen_facil": "Este documento sirve para pedir apoyo economico para tus estudios. "
        "Te piden tus datos personales, demostrar tus notas y explicar por que necesitas el apoyo.",
        "tiempo_estimado": "5 minutos",
        "pasos": [
            {
                "numero": 1,
                "titulo_paso": "¿Tienes tu clasificacion socioeconomica (SISFOH)?",
                "explicacion_facil": "El Estado necesita saber si tu hogar tiene pocos recursos. "
                "No tienes que sacar ningun papel nuevo si ya estas registrado en tu municipalidad.",
                "ejemplo": "Ejemplo: Estar registrado como 'Pobre' o 'Pobre Extremo' en el sistema del SISFOH.",
                "requiere_respuesta": True,
                "placeholder": "Escribe aqui si ya tienes SISFOH o tu distrito",
            },
            {
                "numero": 2,
                "titulo_paso": "Firma la hoja de compromiso (Anexo N° 03)",
                "explicacion_facil": "Es una hoja al final de este documento donde juras que no recibes "
                "otra ayuda economica del Estado al mismo tiempo.",
                "ejemplo": "Ejemplo: Imprimes la ultima pagina, pones tu nombre, DNI y firma.",
                "requiere_respuesta": False,
                "placeholder": "",
            },
        ],
    }
)
