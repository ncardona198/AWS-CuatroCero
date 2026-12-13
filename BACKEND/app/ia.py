"""Modelos de IA que convierten un tramite en la guia paso a paso.

Hay dos proveedores intercambiables (variable IA_PROVEEDOR del .env):
- "nova_api": API directa de Amazon Nova (clave gratis en nova.amazon.com/dev-apis, sin tarjeta). Modelo: Nova 2 Lite.
- "bedrock":  Amazon Nova en AWS Bedrock (requiere cuenta de AWS).

Ambos fuerzan una salida JSON con el contrato y el resultado se valida con Pydantic.
"""

import base64
import json
import logging
import re

from pydantic import ValidationError

from .config import Settings
from .extraccion import ContenidoDocumento
from .schemas import AnalisisDocumento

log = logging.getLogger(__name__)

PROMPT_SISTEMA = """Eres un asistente que traduce trámites del Estado y documentos burocráticos a lenguaje ciudadano.
Tu público: personas mayores, personas con baja alfabetización o con discapacidad visual. Háblales de "tú".

LENGUAJE
- Español simple, frases cortas, sin jerga legal.
- Respeta las palabras del documento original y del país donde se hace el trámite: si dice "boleta", "arriendo",
  "cédula", "UTM", "RUT", "DNI", "junta de vecinos" o "municipalidad", usa esas mismas palabras.
  No las cambies por sinónimos de otros países (por ejemplo, no cambies "boleta" por "factura" ni "arriendo" por "alquiler").
- Si una palabra oficial puede ser difícil, explícala la primera vez (ej.: "UTM es una unidad que usa el Estado para fijar precios").

CONTENIDO: NO PIERDAS DATOS PRÁCTICOS
- "pasos" es la lista ordenada de lo que la persona debe tener o hacer, UNO por paso, en el orden en que lo haría:
  1) primero, cada documento o requisito que debe reunir;
  2) después, los pasos prácticos que el documento mencione: dónde ir o dónde hacerlo, días y horario,
     cuánto cuesta, cómo se paga, cuánto demora la respuesta o la entrega, y qué recibe al final.
- Cada dato concreto del documento (lugar, horario, monto, plazo, fecha límite, teléfono, sitio web) debe aparecer
  en algún paso, copiado tal cual (ej.: "de lunes a viernes de 8:30 a 13:30", "0,1 UTM", "3 días hábiles").
- No inventes requisitos, montos, plazos, lugares ni personas (como testigos o notarios) que el documento no mencione.
  Si algo importante no está claro en el documento, dilo en la explicación.

CAMPOS
- "titulo_documento": nombre corto del trámite.
- "resumen_facil": 2 o 3 frases: para qué sirve, qué le piden y, si el documento lo dice, cuánto cuesta y cuánto demora.
- "tiempo_estimado": tiempo realista para leer y completar esta guía (ej. "5 minutos"). El plazo oficial del trámite va en un paso, no aquí.
- "titulo_paso": corto y claro, puede ser una pregunta (ej.: "¿Tienes tu cédula vigente?").
- "explicacion_facil": qué es y por qué se lo piden, en 1 o 2 frases.
- "ejemplo": empieza con "Ejemplo:" y muestra una situación cotidiana que use solo información coherente con el documento.
- "requiere_respuesta": true solo si la persona debe escribir un dato propio para completar el trámite (su dirección, su RUT, su distrito, etc.).
- "placeholder": si requiere respuesta, una pista breve y natural de qué escribir (ej.: "Ej.: Av. Los Pinos 123, Coquimbo"),
  sin corchetes. Si no requiere respuesta, "".

Responde solo con el JSON pedido."""

INSTRUCCION_USUARIO = "Convierte este documento en una guia paso a paso en lenguaje ciudadano."

def schema_contrato(quitar: set[str] = frozenset()) -> dict:
    """JSON Schema plano (sin $ref ni titles) del contrato, opcionalmente sin algunas claves."""
    schema = AnalisisDocumento.model_json_schema()
    defs = schema.pop("$defs", {})

    def resolver(nodo):
        if isinstance(nodo, dict):
            if "$ref" in nodo:
                return resolver(defs[nodo["$ref"].split("/")[-1]])
            return {k: resolver(v) for k, v in nodo.items() if k != "title" and k not in quitar}
        if isinstance(nodo, list):
            return [resolver(v) for v in nodo]
        return nodo

    return resolver(schema)


class ErrorIA(RuntimeError):
    """Fallo del modelo de IA, con el codigo HTTP que debe devolver la API."""

    def __init__(self, mensaje: str, status: int = 502):
        super().__init__(mensaje)
        self.status = status


def _extraer_json(texto: str) -> dict:
    coincidencia = re.search(r"\{.*\}", texto or "", re.DOTALL)
    if not coincidencia:
        raise ValueError("El modelo no devolvio JSON.")
    return json.loads(coincidencia.group(0))


def _validar(datos: dict) -> AnalisisDocumento:
    analisis = AnalisisDocumento.model_validate(datos)
    for i, paso in enumerate(analisis.pasos, start=1):  # numeracion limpia
        paso.numero = i
        if not paso.requiere_respuesta:
            paso.placeholder = ""
    return analisis


class ClienteIA:
    """Base: reintenta una vez si la respuesta no cumple el contrato."""

    def _pedir_json(self, contenido: ContenidoDocumento) -> dict:  # pragma: no cover
        raise NotImplementedError

    def analizar(self, contenido: ContenidoDocumento) -> AnalisisDocumento:
        ultimo_error: Exception | None = None
        for intento in range(2):
            try:
                return _validar(self._pedir_json(contenido))
            except (ValidationError, ValueError) as exc:
                log.warning("Respuesta invalida del modelo (intento %s): %s", intento + 1, exc)
                ultimo_error = exc
        raise ErrorIA(f"No se pudo obtener una guia valida del modelo: {ultimo_error}")


# --------------------------------------------------------------------------- Nova API (api.nova.amazon.com)
class ClienteNovaAPI(ClienteIA):
    """API directa de Amazon Nova, compatible con el formato de OpenAI. Clave gratis en nova.amazon.com/dev-apis."""

    # Formas de pedir JSON, de la mas estricta a la mas simple; se recuerda la primera que acepte la API
    _FORMATOS = ("json_schema", "json_object", "ninguno")

    def __init__(self, s: Settings):
        from openai import OpenAI

        if not s.nova_api_key:
            raise ErrorIA("Falta NOVA_API_KEY en el .env.", status=503)
        self.s = s
        self.cliente = OpenAI(api_key=s.nova_api_key, base_url=s.nova_api_url, timeout=120, max_retries=2)
        self.schema = schema_contrato()
        self._formato_ok: str | None = None

    def _response_format(self, formato: str) -> dict | None:
        if formato == "json_schema":
            return {"type": "json_schema", "json_schema": {"name": "guia_tramite", "schema": self.schema}}
        if formato == "json_object":
            return {"type": "json_object"}
        return None

    def _pedir_json(self, contenido: ContenidoDocumento) -> dict:
        from openai import APIConnectionError, APIStatusError, BadRequestError

        partes: list[dict] = []
        for formato, datos in contenido.imagenes:
            url = f"data:image/{formato};base64,{base64.b64encode(datos).decode()}"
            partes.append({"type": "image_url", "image_url": {"url": url}})
        if contenido.texto.strip():
            partes.append({"type": "text", "text": f"Documento del tramite:\n<documento>\n{contenido.texto}\n</documento>"})
        partes.append({"type": "text", "text": INSTRUCCION_USUARIO})

        # El schema tambien va en el prompt, por si la API no acepta response_format
        sistema = f"{PROMPT_SISTEMA}\n\nDevuelve un unico objeto JSON que cumpla este JSON Schema:\n{json.dumps(self.schema, ensure_ascii=False)}"
        mensajes = [{"role": "system", "content": sistema}, {"role": "user", "content": partes}]

        formatos = (self._formato_ok,) if self._formato_ok else self._FORMATOS
        for formato in formatos:
            extra = {}
            rf = self._response_format(formato)
            if rf:
                extra["response_format"] = rf
            try:
                respuesta = self.cliente.chat.completions.create(
                    model=self.s.nova_modelo,
                    messages=mensajes,
                    temperature=self.s.temperature,
                    max_tokens=self.s.max_tokens,
                    **extra,
                )
            except BadRequestError as exc:
                if formato != "ninguno" and self._formato_ok is None:
                    log.info("La API no acepto response_format=%s; se prueba el siguiente (%s)", formato, exc)
                    continue
                log.error("Solicitud rechazada por Nova: %s", exc)
                raise ErrorIA("Nova rechazo la solicitud (revisa el tamano o el formato del documento).", 422) from exc
            except APIStatusError as exc:
                log.error("Error de Nova %s: %s", exc.status_code, exc)
                if exc.status_code == 429:
                    raise ErrorIA("Se alcanzo el limite de solicitudes de Nova. Intenta en un minuto.", 429) from exc
                if exc.status_code in (401, 403):
                    raise ErrorIA("La clave de Nova no es valida o no tiene acceso a este modelo.", 503) from exc
                raise ErrorIA("El servicio de IA respondio con un error.") from exc
            except APIConnectionError as exc:
                raise ErrorIA("No se pudo conectar con la API de Nova.") from exc

            self._formato_ok = formato
            return _extraer_json(respuesta.choices[0].message.content or "")
        raise ErrorIA("La API de Nova no acepto ningun formato de respuesta.")


# --------------------------------------------------------------------------- Bedrock (Nova)
NOMBRE_HERRAMIENTA = "entregar_guia_tramite"


class ClienteBedrock(ClienteIA):
    def __init__(self, s: Settings):
        import boto3
        from botocore.config import Config

        self.s = s
        sesion = boto3.Session(profile_name=s.aws_profile or None, region_name=s.aws_region)
        self.cliente = sesion.client(
            "bedrock-runtime", config=Config(read_timeout=120, retries={"max_attempts": 3, "mode": "adaptive"})
        )

    def _pedir_json(self, contenido: ContenidoDocumento) -> dict:
        from botocore.exceptions import BotoCoreError, ClientError, NoCredentialsError

        bloques: list[dict] = [
            {"image": {"format": formato, "source": {"bytes": datos}}} for formato, datos in contenido.imagenes
        ]
        if contenido.texto.strip():
            bloques.append({"text": f"Documento del tramite:\n<documento>\n{contenido.texto}\n</documento>"})
        bloques.append({"text": INSTRUCCION_USUARIO})

        try:
            respuesta = self.cliente.converse(
                modelId=self.s.bedrock_model_id,
                system=[{"text": PROMPT_SISTEMA}],
                messages=[{"role": "user", "content": bloques}],
                inferenceConfig={"maxTokens": self.s.max_tokens, "temperature": self.s.temperature},
                toolConfig={
                    "tools": [{
                        "toolSpec": {
                            "name": NOMBRE_HERRAMIENTA,
                            "description": "Entrega la guia del tramite en el formato exacto que usa la aplicacion.",
                            "inputSchema": {"json": schema_contrato()},
                        }
                    }],
                    "toolChoice": {"tool": {"name": NOMBRE_HERRAMIENTA}},
                },
            )
        except NoCredentialsError as exc:
            raise ErrorIA("El servidor no tiene credenciales de AWS configuradas.", 503) from exc
        except ClientError as exc:
            codigo = exc.response.get("Error", {}).get("Code", "")
            log.error("Error de Bedrock: %s", exc)
            if codigo in ("ThrottlingException", "ServiceQuotaExceededException"):
                raise ErrorIA("Hay muchas solicitudes. Intenta de nuevo en unos segundos.", 429) from exc
            if codigo == "AccessDeniedException":
                raise ErrorIA("Sin acceso al modelo en Bedrock. Revisa permisos.", 503) from exc
            raise ErrorIA("El servicio de IA respondio con un error.") from exc
        except BotoCoreError as exc:
            raise ErrorIA("No se pudo conectar con Bedrock.") from exc

        bloques_resp = respuesta["output"]["message"]["content"]
        for bloque in bloques_resp:
            if "toolUse" in bloque:
                return bloque["toolUse"]["input"]
        return _extraer_json("".join(b.get("text", "") for b in bloques_resp))


def crear_cliente(s: Settings) -> ClienteIA:
    proveedor = s.ia_proveedor.lower().strip()
    if proveedor == "nova_api":
        return ClienteNovaAPI(s)
    if proveedor == "bedrock":
        return ClienteBedrock(s)
    raise ErrorIA(f"IA_PROVEEDOR desconocido: {s.ia_proveedor}. Usa 'nova_api' o 'bedrock'.", 503)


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
