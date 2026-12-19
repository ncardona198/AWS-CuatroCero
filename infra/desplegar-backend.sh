#!/usr/bin/env bash
# Despliega el backend CuatroCero en AWS Lambda (imagen de contenedor + Function URL).
#
# Uso:
#   bash infra/desplegar-backend.sh                 # despliegue normal
#   CORS_ORIGENES="https://x.amplify.app" bash infra/desplegar-backend.sh
#   IA_PROVEEDOR=nova_api bash infra/desplegar-backend.sh   # usa NOVA_API_KEY
#   TAG=v2 bash infra/desplegar-backend.sh          # tag de imagen manual
#   FORZAR_CFN=1 bash infra/desplegar-backend.sh    # fuerza el update del stack
#
# CloudFormation solo se actualiza si cambia la infraestructura (plantilla
# infra/backend.yaml o parametros que no son la imagen). Si solo cambio el
# codigo del backend, actualiza la Lambda directamente con la imagen nueva.
# La huella de la infra que se aplico queda en el tag InfraHash del stack.
#
# Requiere: aws cli autenticado (perfil demo-cf), docker, curl.
set -euo pipefail

REGION="${REGION:-us-east-2}"
PROFILE="${AWS_PROFILE:-demo-cf}"
STACK="${STACK:-cuatrocero-backend}"
REPO="${REPO:-cuatrocero-backend}"
CORS_ORIGENES="${CORS_ORIGENES:-*}"
IA_PROVEEDOR="${IA_PROVEEDOR:-bedrock}"
MODO_SIMULADO="${MODO_SIMULADO:-false}"
MAX_MB_ARCHIVO="${MAX_MB_ARCHIVO:-5}"
FUNCION="${FUNCION:-cuatrocero-backend}"

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TAG="${TAG:-$(git -C "$RAIZ" rev-parse --short HEAD 2>/dev/null || echo v1)-$(date +%H%M%S)}"

# Clave de la API directa de Nova: solo hace falta si IA_PROVEEDOR=nova_api.
# Se toma de la variable de entorno o de BACKEND/.env (que git ignora); nunca
# se escribe en el repositorio. Con IA_PROVEEDOR=bedrock queda vacia.
if [ -z "${NOVA_API_KEY:-}" ] && [ -f "$RAIZ/BACKEND/.env" ]; then
  NOVA_API_KEY="$(sed -n 's/^[[:space:]]*NOVA_API_KEY[[:space:]]*=[[:space:]]*//p' "$RAIZ/BACKEND/.env" \
    | tail -1 | tr -d '"'"'"'[:space:]')"
fi
NOVA_API_KEY="${NOVA_API_KEY:-}"

aws() { command aws --profile "$PROFILE" --region "$REGION" "$@"; }

CUENTA="$(aws sts get-caller-identity --query Account --output text)"
ECR="$CUENTA.dkr.ecr.$REGION.amazonaws.com"
echo "== Cuenta $CUENTA / region $REGION / tag $TAG =="

# 1. Repositorio ECR (idempotente).
if ! aws ecr describe-repositories --repository-names "$REPO" >/dev/null 2>&1; then
  aws ecr create-repository --repository-name "$REPO" \
    --image-scanning-configuration scanOnPush=true \
    --tags Key=Project,Value=cuatrocero >/dev/null
  echo "== ECR: repositorio $REPO creado =="
fi

# 2. Imagen: build y push.
# Docker en este equipo usa el helper "pass", que no esta inicializado; usamos un
# DOCKER_CONFIG temporal para que el login de ECR guarde el token en un archivo.
export DOCKER_CONFIG="${DOCKER_CONFIG:-/tmp/opencode/docker-cuatrocero}"
mkdir -p "$DOCKER_CONFIG"
aws ecr get-login-password | docker login --username AWS --password-stdin "$ECR" >/dev/null
docker build --platform linux/amd64 --provenance=false --sbom=false -t "$REPO:$TAG" "$RAIZ/BACKEND"
docker tag "$REPO:$TAG" "$ECR/$REPO:$TAG"
docker push "$ECR/$REPO:$TAG"
echo "== Imagen publicada: $ECR/$REPO:$TAG =="

# 3. Stack de CloudFormation (rol, logs, funcion, Function URL).
# Solo se actualiza si cambio la plantilla o algun parametro de infraestructura;
# si no, se actualiza la Lambda directamente con la imagen nueva.
HUELLA_INFRA="$({
  sha256sum "$RAIZ/infra/backend.yaml"
  printf 'CorsOrigenes=%s\n' "$CORS_ORIGENES"
  printf 'IaProveedor=%s\n' "$IA_PROVEEDOR"
  printf 'ModoSimulado=%s\n' "$MODO_SIMULADO"
  printf 'MaxMbArchivo=%s\n' "$MAX_MB_ARCHIVO"
  printf 'NovaApiKey=%s' "$NOVA_API_KEY" | sha256sum
} | sha256sum | awk '{print $1}')"

# Un create fallido deja el stack en ROLLBACK_COMPLETE, que no admite updates: hay que borrarlo.
ESTADO_STACK="$(aws cloudformation describe-stacks --stack-name "$STACK" \
  --query "Stacks[0].StackStatus" --output text 2>/dev/null || echo NO_EXISTE)"
if [ "$ESTADO_STACK" = "ROLLBACK_COMPLETE" ]; then
  echo "== Stack en ROLLBACK_COMPLETE: borrando para recrear =="
  aws cloudformation delete-stack --stack-name "$STACK"
  aws cloudformation wait stack-delete-complete --stack-name "$STACK"
  ESTADO_STACK="NO_EXISTE"
fi

ACTUAL="$(aws cloudformation describe-stacks --stack-name "$STACK" \
  --query "Stacks[0].[Tags[?Key=='InfraHash'].Value|[0], Parameters[?ParameterKey=='CorsOrigenes'].ParameterValue|[0], Parameters[?ParameterKey=='IaProveedor'].ParameterValue|[0], Parameters[?ParameterKey=='ModoSimulado'].ParameterValue|[0], Parameters[?ParameterKey=='MaxMbArchivo'].ParameterValue|[0]]" \
  --output text 2>/dev/null || echo "None None None None None")"
read -r HUELLA_ACTUAL CORS_ACTUAL PROVEEDOR_ACTUAL SIMULADO_ACTUAL MAXMB_ACTUAL <<<"$ACTUAL"

NECESITA_CFN=0
if [ "$ESTADO_STACK" = "NO_EXISTE" ]; then
  NECESITA_CFN=1
elif [ "$HUELLA_ACTUAL" != "$HUELLA_INFRA" ] \
  || [ "$CORS_ACTUAL" != "$CORS_ORIGENES" ] \
  || [ "$PROVEEDOR_ACTUAL" != "$IA_PROVEEDOR" ] \
  || [ "$SIMULADO_ACTUAL" != "$MODO_SIMULADO" ] \
  || [ "$MAXMB_ACTUAL" != "$MAX_MB_ARCHIVO" ]; then
  NECESITA_CFN=1
fi
if [ "${FORZAR_CFN:-0}" = "1" ]; then
  NECESITA_CFN=1
fi

if [ "$NECESITA_CFN" = "1" ]; then
  echo "== Infraestructura nueva o cambiada: actualizando stack $STACK =="
  aws cloudformation deploy \
    --stack-name "$STACK" \
    --template-file "$RAIZ/infra/backend.yaml" \
    --capabilities CAPABILITY_NAMED_IAM \
    --tags Project=cuatrocero InfraHash="$HUELLA_INFRA" \
    --parameter-overrides \
        ImageUri="$ECR/$REPO:$TAG" \
        CorsOrigenes="$CORS_ORIGENES" \
        IaProveedor="$IA_PROVEEDOR" \
        ModoSimulado="$MODO_SIMULADO" \
        MaxMbArchivo="$MAX_MB_ARCHIVO" \
        NovaApiKey="$NOVA_API_KEY"
else
  echo "== Infraestructura sin cambios: actualizando solo el codigo de $FUNCION =="
  aws lambda update-function-code \
    --function-name "$FUNCION" \
    --image-uri "$ECR/$REPO:$TAG" \
    --query "LastUpdateStatus" --output text
  aws lambda wait function-updated --function-name "$FUNCION"
fi

URL="$(aws lambda get-function-url-config --function-name "$FUNCION" \
  --query "FunctionUrl" --output text)"

echo
echo "== Function URL: $URL =="
echo "== Esperando a que el contenedor quede listo (cold start) =="
for intento in 1 2 3 4 5 6; do
  if curl -fsS --max-time 60 "${URL}api/salud"; then
    echo
    echo "== OK: /api/salud responde =="
    break
  fi
  echo "   intento $intento fallo; reintentando en 10 s..."
  sleep 10
done
