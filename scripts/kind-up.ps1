$ErrorActionPreference = "Stop"
kind create cluster --config kind-config.yaml --wait 90s
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
kubectl config use-context kind-rocketbench
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

