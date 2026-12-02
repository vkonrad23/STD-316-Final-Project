$ErrorActionPreference = "Stop"
kind delete cluster --name rocketbench
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

