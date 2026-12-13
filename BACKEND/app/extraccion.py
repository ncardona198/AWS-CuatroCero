"""Convierte lo que sube el usuario (PDF, imagen o texto) en contenido para el modelo."""

from dataclasses import dataclass, field

import pymupdf

# Formatos de imagen que acepta la API Converse de Bedrock
FORMATOS_IMAGEN = {
    "image/png": "png",
    "image/jpeg": "jpeg",
    "image/jpg": "jpeg",
    "image/webp": "webp",
    "image/gif": "gif",
}

# Si un PDF trae menos texto que esto, se asume escaneado y se envian sus paginas como imagen
MIN_CARACTERES_PDF_CON_TEXTO = 200


class EntradaInvalida(ValueError):
    """Archivo o texto que no se puede procesar."""


@dataclass
class ContenidoDocumento:
    texto: str = ""
    imagenes: list[tuple[str, bytes]] = field(default_factory=list)  # (formato, bytes)

    def vacio(self) -> bool:
        return not self.texto.strip() and not self.imagenes


def desde_texto(texto: str, max_caracteres: int) -> ContenidoDocumento:
    texto = texto.strip()
    if not texto:
        raise EntradaInvalida("El texto esta vacio.")
    return ContenidoDocumento(texto=texto[:max_caracteres])


def desde_pdf(datos: bytes, max_caracteres: int, max_paginas_imagen: int) -> ContenidoDocumento:
    try:
        doc = pymupdf.open(stream=datos, filetype="pdf")
    except Exception as exc:
        raise EntradaInvalida("No se pudo abrir el PDF. Revisa que no este danado ni protegido.") from exc

    with doc:
        texto = "\n\n".join(pagina.get_text() for pagina in doc).strip()
        if len(texto) >= MIN_CARACTERES_PDF_CON_TEXTO:
            return ContenidoDocumento(texto=texto[:max_caracteres])

        # PDF escaneado: se renderizan las primeras paginas como PNG para que Nova las lea
        imagenes = [
            ("png", pagina.get_pixmap(dpi=150).tobytes("png"))
            for pagina in doc.pages(0, min(len(doc), max_paginas_imagen))
        ]
    contenido = ContenidoDocumento(texto=texto, imagenes=imagenes)
    if contenido.vacio():
        raise EntradaInvalida("El PDF no tiene contenido legible.")
    return contenido


def desde_imagen(datos: bytes, tipo_mime: str) -> ContenidoDocumento:
    formato = FORMATOS_IMAGEN.get(tipo_mime)
    if not formato:
        raise EntradaInvalida(f"Formato de imagen no soportado: {tipo_mime}. Usa PNG, JPG o WEBP.")
    return ContenidoDocumento(imagenes=[(formato, datos)])


def desde_archivo(
    datos: bytes, tipo_mime: str, nombre: str, max_caracteres: int, max_paginas_imagen: int
) -> ContenidoDocumento:
    nombre = (nombre or "").lower()
    tipo_mime = (tipo_mime or "").lower()
    if tipo_mime == "application/pdf" or nombre.endswith(".pdf"):
        return desde_pdf(datos, max_caracteres, max_paginas_imagen)
    if tipo_mime in FORMATOS_IMAGEN:
        return desde_imagen(datos, tipo_mime)
    if tipo_mime.startswith("text/") or nombre.endswith(".txt"):
        return desde_texto(datos.decode("utf-8", errors="replace"), max_caracteres)
    raise EntradaInvalida("Tipo de archivo no soportado. Sube un PDF, una imagen (PNG/JPG/WEBP) o pega el texto.")
