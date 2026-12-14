"""Configuracion leida de variables de entorno (o del archivo .env)."""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    # Proveedor de IA: "nova_api" (API directa de Nova, gratis) o "bedrock" (Nova en AWS, requiere cuenta)
    ia_proveedor: str = "nova_api"

    # Nova API directa (clave en https://nova.amazon.com/dev-apis)
    nova_api_key: str | None = None
    nova_api_url: str = "https://api.nova.amazon.com/v1"
    nova_modelo: str = "nova-2-lite-v1"  # limite gratis: 20 solicitudes/min y 500/dia

    # AWS / Bedrock
    aws_region: str = "us-east-1"
    aws_profile: str | None = None
    # Perfil de inferencia de Nova Lite (en us-east-1 tambien sirve "amazon.nova-lite-v1:0")
    bedrock_model_id: str = "us.amazon.nova-lite-v1:0"
    max_tokens: int = 3000
    # Tiempo maximo para todo el analisis con IA (llamadas y reintentos). Debe ser MENOR que el limite
    # del frontend (60 s en frontend/src/api.ts) para que el usuario reciba un mensaje claro.
    ia_tiempo_max_s: int = 45
    temperature: float = 0.2

    # true = no llama a AWS y devuelve un ejemplo fijo (para que el frontend avance sin credenciales)
    modo_simulado: bool = False

    # Limites de entrada
    max_mb_archivo: int = 10
    max_caracteres_texto: int = 60_000
    max_paginas_como_imagen: int = 5  # PDF escaneado: paginas que se envian como imagen

    # CORS: origenes del frontend separados por coma ("*" en desarrollo)
    cors_origenes: str = "*"


@lru_cache
def get_settings() -> Settings:
    return Settings()
