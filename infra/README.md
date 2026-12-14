# Despliegue en AWS — CuatroCero

Arquitectura elegida (opción A): **Amplify Gen 3** para el frontend estático y
**Lambda + Function URL** para el backend FastAPI.

```
Navegador
  ├── https://cuatrocero.amplify.app          (Amplify: .output/public, SPA)
  └── https://...lambda-url.us-east-2.on.aws  (Lambda + Lambda Web Adapter)
                                                └── Bedrock Nova Lite
```

Region: **us-east-2** (la organización bloquea us-east-1 con una SCP).
Cuenta: `518517226220`, perfil AWS `demo-cf`.

## Volver a desplegar el backend

```bash
# 1. autenticado con el perfil correcto
export AWS_PROFILE=demo-cf

# 2. despliegue completo: ECR -> docker build/push -> CloudFormation -> smoke test
bash infra/desplegar-backend.sh

# con IA real (cuando Bedrock este verificado en la cuenta)
MODO_SIMULADO=false bash infra/desplegar-backend.sh

# cerrando CORS al dominio del frontend
CORS_ORIGENES="https://cuatrocero.amplify.app" bash infra/desplegar-backend.sh
```

Variables opcionales: `REGION`, `STACK`, `REPO`, `TAG`, `IA_PROVEEDOR`,
`MODO_SIMULADO`, `CORS_ORIGENES`, `MAX_MB_ARCHIVO`.

## Volver a desplegar el frontend

```bash
cd frontend
aws amplifygen3 var set VITE_API_URL "https://<function-url>"   # --env production
aws amplifygen3 deploy                                          # --env production
```

`VITE_API_URL` se incrusta en build, así que **cualquier cambio de URL del
backend exige redeploy** del frontend.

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
