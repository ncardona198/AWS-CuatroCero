# Imagen del backend (FastAPI) para AWS Lambda con Lambda Web Adapter.
# Base no-AWS a proposito: el adaptador incluye el Runtime Interface Client, y
# asi uvicorn arranca como en cualquier contenedor (sin el entrypoint de Lambda).
FROM python:3.12-slim-bookworm AS build

RUN pip install --no-cache-dir uv==0.13.1

WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN uv export --frozen --no-dev --no-hashes --no-emit-project -o requirements.txt \
    && pip install --no-cache-dir --target /deps -r requirements.txt

FROM python:3.12-slim-bookworm

# El adaptador traduce el evento HTTP de la Function URL a una peticion a uvicorn.
COPY --from=public.ecr.aws/awsguru/aws-lambda-adapter:1.1.0 /lambda-adapter /opt/extensions/lambda-adapter

WORKDIR /app
COPY --from=build /deps /app
COPY app /app/app

ENV PYTHONPATH=/app \
    PORT=8080 \
    AWS_LWA_PORT=8080 \
    AWS_LWA_READINESS_CHECK_PATH=/api/salud \
    AWS_LWA_READINESS_CHECK_TIMEOUT_SECONDS=20

CMD ["python", "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8080"]
