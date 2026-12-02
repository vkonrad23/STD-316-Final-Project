#!/usr/bin/env bash
set -euo pipefail

kind create cluster --config kind-config.yaml --wait 90s
kubectl config use-context kind-rocketbench

