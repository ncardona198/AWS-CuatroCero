#!/usr/bin/env bash
# Monitoreo de costo y operativo del proyecto CuatroCero.
#
# Crea (idempotente):
#   - topic SNS "cuatrocero-alertas" con suscripcion por correo
#   - 6 alarmas de CloudWatch que publican en ese topic
#   - presupuesto mensual del proyecto con alertas por correo
#
# Uso:
#   bash infra/monitoreo.sh
#   EMAIL=otro@correo.com PRESUPUESTO=5 bash infra/monitoreo.sh
#
# Coste: los dos primeros presupuestos y las 10 primeras alarmas del mes son
# gratuitos, y las notificaciones por correo de SNS tambien. Total: $0.
set -euo pipefail

REGION="${REGION:-us-east-2}"
PROFILE="${AWS_PROFILE:-demo-cf}"
EMAIL="${EMAIL:-n.cardona1@utp.edu.co}"
PRESUPUESTO="${PRESUPUESTO:-3}"

TOPIC="cuatrocero-alertas"
FUNCION="cuatrocero-backend"
MODELO="us.amazon.nova-lite-v1:0"

aws() { command aws --profile "$PROFILE" --region "$REGION" "$@"; }

CUENTA="$(aws sts get-caller-identity --query Account --output text)"
echo "== Cuenta $CUENTA / region $REGION / presupuesto \$$PRESUPUESTO / avisos a $EMAIL =="

# 1. Topic SNS y suscripcion por correo.
TOPIC_ARN="$(aws sns create-topic --name "$TOPIC" --query TopicArn --output text)"
echo "== SNS: $TOPIC_ARN =="

YA_SUSCRITO="$(aws sns list-subscriptions-by-topic --topic-arn "$TOPIC_ARN" \
  --query "Subscriptions[?Endpoint=='$EMAIL'].SubscriptionArn" --output text)"
if [ -z "$YA_SUSCRITO" ]; then
  aws sns subscribe --topic-arn "$TOPIC_ARN" --protocol email --notification-endpoint "$EMAIL" \
    --query SubscriptionArn --output text >/dev/null
  echo "== Suscripcion creada: revisa $EMAIL y confirma el correo de AWS =="
else
  echo "== Suscripcion ya existente ($YA_SUSCRITO) =="
fi

# 2. Alarmas de CloudWatch. Todas avisan al topic y tratan "sin datos" como OK,
#    para que una Lambda sin trafico no dispare falsos positivos.
alarma() { # nombre descripcion metrica estadistica operador umbral periodo
  # p95/p90... van por --extended-statistic; Sum/Maximum por --statistic.
  local bandera="--statistic"
  case "$4" in p*) bandera="--extended-statistic" ;; esac
  aws cloudwatch put-metric-alarm \
    --alarm-name "$1" \
    --alarm-description "$2" \
    --namespace AWS/Lambda --metric-name "$3" \
    --dimensions Name=FunctionName,Value="$FUNCION" \
    "$bandera" "$4" --comparison-operator "$5" --threshold "$6" --period "$7" \
    --evaluation-periods 1 --datapoints-to-alarm 1 \
    --treat-missing-data notBreaching \
    --alarm-actions "$TOPIC_ARN" >/dev/null
  echo "== Alarma: $1 =="
}

alarma "c4-lambda-errores" \
  "El backend devuelve errores en mas de 3 invocaciones en 5 min" \
  Errors Sum GreaterThanThreshold 3 300
alarma "c4-lambda-throttles" \
  "El backend se quedo sin concurrencia (throttles)" \
  Throttles Sum GreaterThanThreshold 0 300
alarma "c4-lambda-lento" \
  "p95 de duracion por encima de 90 s (timeout 120 s)" \
  Duration p95 GreaterThanThreshold 90000 300
alarma "c4-url-4xx" \
  "Mas de 50 peticiones invalidas en 5 min (posible abuso del endpoint)" \
  Url4xxCount Sum GreaterThanThreshold 50 300

# Bedrock tiene su propio namespace y se mide por modelo.
aws cloudwatch put-metric-alarm \
  --alarm-name "c4-bedrock-latencia" \
  --alarm-description "Nova Lite tarda mas de 30 s (p95); normalmente responde en 4-9 s" \
  --namespace AWS/Bedrock --metric-name InvocationLatency \
  --dimensions Name=ModelId,Value="$MODELO" \
  --extended-statistic p95 --comparison-operator GreaterThanThreshold --threshold 30000 \
  --period 300 --evaluation-periods 1 --datapoints-to-alarm 1 \
  --treat-missing-data notBreaching \
  --alarm-actions "$TOPIC_ARN" >/dev/null
echo "== Alarma: c4-bedrock-latencia =="

aws cloudwatch put-metric-alarm \
  --alarm-name "c4-bedrock-volumen" \
  --alarm-description "Mas de 300 invocaciones a Nova Lite en 1 h (bucle o abuso)" \
  --namespace AWS/Bedrock --metric-name Invocations \
  --dimensions Name=ModelId,Value="$MODELO" \
  --statistic Sum --comparison-operator GreaterThanThreshold --threshold 300 \
  --period 3600 --evaluation-periods 1 --datapoints-to-alarm 1 \
  --treat-missing-data notBreaching \
  --alarm-actions "$TOPIC_ARN" >/dev/null
echo "== Alarma: c4-bedrock-volumen =="

# 3. Presupuesto mensual del proyecto (solo servicios de CuatroCero).
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

cat > "$TMP/presupuesto.json" <<JSON
{
  "BudgetName": "cuatrocero-mensual",
  "BudgetLimit": { "Amount": "$PRESUPUESTO", "Unit": "USD" },
  "TimeUnit": "MONTHLY",
  "BudgetType": "COST",
  "CostFilters": {
    "Service": [
      "AWS Lambda",
      "Amazon Bedrock",
      "Amazon Elastic Container Registry",
      "AmazonCloudWatch",
      "AWS Amplify"
    ]
  }
}
JSON

cat > "$TMP/avisos.json" <<JSON
[
  {
    "Notification": { "NotificationType": "ACTUAL", "ComparisonOperator": "GREATER_THAN", "Threshold": 50, "ThresholdType": "PERCENTAGE" },
    "Subscribers": [ { "SubscriptionType": "EMAIL", "Address": "$EMAIL" } ]
  },
  {
    "Notification": { "NotificationType": "ACTUAL", "ComparisonOperator": "GREATER_THAN", "Threshold": 80, "ThresholdType": "PERCENTAGE" },
    "Subscribers": [ { "SubscriptionType": "EMAIL", "Address": "$EMAIL" } ]
  },
  {
    "Notification": { "NotificationType": "ACTUAL", "ComparisonOperator": "GREATER_THAN", "Threshold": 100, "ThresholdType": "PERCENTAGE" },
    "Subscribers": [ { "SubscriptionType": "EMAIL", "Address": "$EMAIL" } ]
  },
  {
    "Notification": { "NotificationType": "FORECASTED", "ComparisonOperator": "GREATER_THAN", "Threshold": 100, "ThresholdType": "PERCENTAGE" },
    "Subscribers": [ { "SubscriptionType": "EMAIL", "Address": "$EMAIL" } ]
  }
]
JSON

if aws budgets describe-budget --account-id "$CUENTA" --budget-name cuatrocero-mensual >/dev/null 2>&1; then
  echo "== Presupuesto existente: actualizando =="
  aws budgets update-budget --account-id "$CUENTA" --new-budget "file://$TMP/presupuesto.json" >/dev/null
else
  aws budgets create-budget --account-id "$CUENTA" --budget "file://$TMP/presupuesto.json" >/dev/null
  echo "== Presupuesto cuatrocero-mensual creado =="
fi

# Los avisos no se pueden editar: se borran los que haya y se recrean.
python3 - "$TMP/avisos.json" "$CUENTA" "$PROFILE" "$REGION" <<'PY'
import json, subprocess, sys

avisos_path, cuenta, perfil, region = sys.argv[1:5]
avisos = json.load(open(avisos_path))

def aws(*args, check=True):
    return subprocess.run(
        ["aws", "--profile", perfil, "--region", region, "budgets", *args],
        capture_output=True, text=True, check=check,
    )

# Borrar los existentes (si los hay).
salida = aws("describe-notifications-for-budget", "--account-id", cuenta,
             "--budget-name", "cuatrocero-mensual").stdout
for aviso in json.loads(salida or "{}").get("Notifications", []):
    aws("delete-notification", "--account-id", cuenta, "--budget-name", "cuatrocero-mensual",
        "--notification", json.dumps(aviso), check=False)

for aviso in avisos:
    r = aws("create-notification", "--account-id", cuenta, "--budget-name", "cuatrocero-mensual",
            "--notification", json.dumps(aviso["Notification"]),
            "--subscribers", json.dumps(aviso["Subscribers"]), check=False)
    if r.returncode != 0:
        print("AVISO:", r.stderr.strip()[:300])
        sys.exit(1)

print("== Avisos del presupuesto configurados ==")
PY

echo
echo "== Resumen =="
aws budgets describe-budget --account-id "$CUENTA" --budget-name cuatrocero-mensual \
  --query "Budget.[BudgetName,BudgetLimit.Amount]" --output text
aws budgets describe-budget --account-id "$CUENTA" --budget-name cuatrocero-mensual \
  --query "Budget.CostFilters.Service" --output text
aws budgets describe-notifications-for-budget --account-id "$CUENTA" --budget-name cuatrocero-mensual \
  --query "Notifications[].[NotificationType,Threshold]" --output text
echo "Suscriptores: $EMAIL (SNS: $(aws sns list-subscriptions-by-topic --topic-arn "$TOPIC_ARN" \
  --query "Subscriptions[0].SubscriptionArn" --output text))"
aws cloudwatch describe-alarms --alarm-name-prefix c4- \
  --query "MetricAlarms[].[AlarmName,StateValue]" --output text
