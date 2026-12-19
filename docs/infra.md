# Despliegue en AWS — CuatroCero

← [README del proyecto](../README.md) · [Frontend](frontend.md) · [Backend](backend.md)

Guía para desplegar y operar el proyecto en tu propia cuenta de AWS. Arquitectura:
**Amplify Gen 3** para el frontend estático y **Lambda + Function URL** para el backend FastAPI.

```
Navegador
  ├── https://<tu-app>.amplify.app              (Amplify: .output/public, SPA)
  └── https://<id>.lambda-url.<region>.on.aws   (Lambda + Lambda Web Adapter)
                                                 └── Bedrock Nova Lite
```

Antes de empezar, autentica la AWS CLI con tu perfil y define tu región (los ejemplos usan
`us-east-2`; cámbiala por la tuya si hace falta):

```bash
export AWS_PROFILE=<tu-perfil>
export AWS_REGION=us-east-2
```

Los scripts usan valores por defecto del proyecto (`REGION=us-east-2`,
`STACK=cuatrocero-backend`, `REPO=cuatrocero-backend`) y toman el perfil de `AWS_PROFILE`.
Si tu cuenta o región son distintas, sobreescríbelos con variables de entorno.

## Volver a desplegar el backend

```bash
# 1. autenticado con tu perfil
export AWS_PROFILE=<tu-perfil>

# 2. despliegue: ECR -> docker build/push -> CloudFormation (solo si cambio
#    la infra) o update directo de la Lambda -> smoke test
bash infra/desplegar-backend.sh

# con IA real (cuando Bedrock este verificado en la cuenta)
MODO_SIMULADO=false bash infra/desplegar-backend.sh

# cerrando CORS al dominio del frontend
CORS_ORIGENES="https://<tu-app>.amplify.app" bash infra/desplegar-backend.sh

# forzar update del stack de CloudFormation aunque la infra no haya cambiado
FORZAR_CFN=1 bash infra/desplegar-backend.sh
```

Variables opcionales: `REGION`, `STACK`, `REPO`, `TAG`, `IA_PROVEEDOR`,
`MODO_SIMULADO`, `CORS_ORIGENES`, `MAX_MB_ARCHIVO`, `FUNCION`, `FORZAR_CFN`.

El script guarda en el tag `InfraHash` del stack una huella de
`infra/backend.yaml` + los parametros de infra (CORS, proveedor, simulado,
tamano maximo y la clave Nova). Si la huella no cambia, **no** corre
`cloudformation deploy`: solo actualiza el codigo de la Lambda con la imagen
nueva (`lambda update-function-code`), igual que hace el workflow de GitHub.

## Despliegue manual del frontend (emergencias)

El deploy normal es automático por push (ver abajo). Para forzar uno manual:

```bash
cd frontend
aws amplifygen3 var set VITE_API_URL "https://<function-url>"   # --env production
aws amplifygen3 deploy                                          # --env production
```

`VITE_API_URL` se incrusta en build, así que **cualquier cambio de URL del
backend exige redeploy** del frontend.

## Despliegue automático desde GitHub

### Frontend (Amplify Gen 3 con repo conectado)

La app de Amplify (nombre `cuatrocero` en `frontend/amplify.jsonc`) se conecta al
repositorio de GitHub con root dir `frontend`; una vez conectada, Amplify construye y
publica solo:

- push a `main` → entorno `production` (`https://<tu-app>.amplify.app`)
- push a cualquier otra rama o pull request → entorno `preview` con su propia URL

Para conectar/recrear la conexión en tu cuenta (requiere instalar la GitHub App de Amplify
en un navegador, no se puede hacer headless):

```bash
cd frontend
aws amplifygen3 app edit --app cuatrocero \
  --git https://github.com/<tu-usuario>/<tu-repo> \
  --git-branch main \
  --root-dir frontend
```

Además, `.github/workflows/frontend-ci.yml` corre `npm ci`, `npm run test` y
`npm run build` en cada push/PR que toque `frontend/`.

`VITE_API_URL` sigue guardada por entorno (`aws amplifygen3 var list`), así que
cambiar la URL del backend solo requiere `var set`; los builds siguientes ya la
toman.

### Backend (GitHub Actions)

`.github/workflows/deploy-backend.yml` compila la imagen, la sube a ECR y
actualiza la Lambda en cada push a `main` que toque `BACKEND/**`.
`.github/workflows/ci.yml` corre `uv run pytest` en cambios de `BACKEND/`.

No hay secretos en GitHub: usa OIDC. El rol de IAM para GitHub Actions (por defecto
`cuatrocero-github-actions`) solo puede asumirse desde `main`: acepta el claim `sub`
clásico `repo:<owner>/<repo>:ref:refs/heads/main` y la variante de GitHub con IDs
inmutables `repo:<owner>@<id>/<repo>@<id>:ref:refs/heads/main`. Tiene permiso
únicamente sobre el repo ECR y la función.

> En tu propia cuenta, actualiza el ARN del rol en `.github/workflows/deploy-backend.yml`
> (`role-to-assume`) y asegúrate de que el rol y el proveedor OIDC de GitHub existan.

Lo que el workflow **no** hace: tocar CloudFormation. Si cambia
`infra/backend.yaml`, variables de entorno de la Lambda, memoria, CORS, etc.,
hay que correr el script (que detecta el cambio de infra y actualiza el stack;
si solo cambio el codigo del backend, el workflow de GitHub ya basta):

```bash
bash infra/desplegar-backend.sh
```

## Variables y claves (dónde va el `.env`)

Hay dos proveedores de IA y **solo uno necesita clave**:

| `IA_PROVEEDOR` | Autenticación | Clave |
|---|---|---|
| `bedrock` (actual) | rol IAM `cuatrocero-backend-role` con `bedrock:InvokeModel` | **ninguna** |
| `nova_api` | `NOVA_API_KEY` de https://nova.amazon.com/dev-apis | en `NOVA_API_KEY` |

El contenedor **nunca lee un `.env` en AWS**: `config.py` usa `env_file=".env"`
solo para desarrollo local. En Lambda, la configuración llega por variables de
entorno del stack.

- **Local**: `cp BACKEND/.env.example BACKEND/.env` y pon ahí tus valores (git
  ignora `.env`).
- **Lambda**: `infra/desplegar-backend.sh` lee `NOVA_API_KEY` del entorno o de
  `BACKEND/.env` y lo pasa como parámetro `NoEcho` del stack, que termina como
  variable de entorno de la función. No hay que subir el `.env` a ningún lado.

Cambiar de proveedor:

```bash
IA_PROVEEDOR=nova_api bash infra/desplegar-backend.sh   # usa NOVA_API_KEY
IA_PROVEEDOR=bedrock   bash infra/desplegar-backend.sh   # sin clave
```

## Monitoreo y presupuesto

```bash
EMAIL=tu-correo@ejemplo.com bash infra/monitoreo.sh              # $3/mes y avisos a ese correo
EMAIL=otro@correo.com PRESUPUESTO=5 bash infra/monitoreo.sh      # otro límite mensual
```

Crea o actualiza (idempotente):

- **Presupuesto `cuatrocero-mensual`**: $3/mes, filtrado a los servicios del
  proyecto (Lambda, Bedrock, ECR, CloudWatch, Amplify). Avisa por correo al
  50 %, 80 % y 100 % del gasto real, y al 100 % del **proyectado**.
- **Topic SNS `cuatrocero-alertas`** con suscripción por correo. Ojo: hay que
  pulsar el enlace de confirmación del primer correo de AWS, si no las alarmas
  no llegan (los avisos del presupuesto sí, esos van directos).
- **6 alarmas de CloudWatch** que publican en ese topic:

| Alarma | Métrica | Umbral |
|---|---|---|
| `c4-lambda-errores` | `Errors` | > 3 en 5 min |
| `c4-lambda-throttles` | `Throttles` | > 0 en 5 min |
| `c4-lambda-lento` | `Duration` p95 | > 90 s (timeout 120 s) |
| `c4-url-4xx` | `Url4xxCount` | > 50 en 5 min |
| `c4-bedrock-latencia` | `InvocationLatency` p95 | > 30 s |
| `c4-bedrock-volumen` | `Invocations` | > 300 en 1 h |

Todas tratan "sin datos" como OK (`notBreaching`), para que una Lambda sin
tráfico no genere falsos positivos.

Coste del monitoreo: **$0** (los 2 primeros presupuestos y las 10 primeras
alarmas del mes son gratuitos, y el correo de SNS también).

Pendiente de decidir: una **acción de presupuesto** que al 100 % adjunte una
política IAM al rol `cuatrocero-backend-role` denegando `bedrock:InvokeModel`
(cortacircuitos). Budgets se refresca ~3 veces al día, así que es una red de
seguridad, no un freno en tiempo real.

## Comandos utiles

```bash
aws logs tail /aws/lambda/cuatrocero-backend --follow
aws amplifygen3 logs get
aws amplifygen3 app list
curl https://<function-url>/api/salud
```

## Apagar todo

```bash
aws cloudformation delete-stack --stack-name cuatrocero-backend
aws ecr delete-repository --repository-name cuatrocero-backend --force
aws amplifygen3 app delete --app cuatrocero --yes
```

## Notas aprendidas (para no repetirlas)

- La imagen base `public.ecr.aws/lambda/python` exige un handler de un solo
  argumento; con Lambda Web Adapter hay que usar una base no-AWS
  (`python:3.12-slim`), que ya trae el Runtime Interface Client.
- `docker build` con buildx publica un manifest con atestaciones que Lambda
  rechaza: usar `--provenance=false --sbom=false`.
- Una Function URL con `AuthType: NONE` necesita **dos** permisos:
  `lambda:InvokeFunctionUrl` y `lambda:InvokeFunction` (con
  `InvokedViaFunctionUrl`).
- Si se configura CORS en la Function URL **y** en FastAPI, el navegador recibe
  cabeceras duplicadas y bloquea la respuesta. CORS solo en FastAPI.
- Lambda acepta 6 MB por invocacion sincrona: el frontend limita a 5 MB.
- `pymupdf>=2` arrastra onnxruntime + layout (~330 MB extra). Con 1.x la imagen
  baja a ~440 MB y arranca mas rapido.
