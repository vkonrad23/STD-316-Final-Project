# RocketBench runbook

## Local start

1. Install Docker Desktop and Docker Compose.
2. Copy `.env.example` to `.env` and change the local-only password.
3. Run `docker compose up --build -d`.
4. Open <http://localhost:8080>. Verify `/health/ready` reports `{"status":"ready"}`.

## Kubernetes deploy

1. Create the three-node kind cluster with `./scripts/kind-up.ps1` on Windows (or the `.sh` equivalent in WSL/Git Bash).
2. Make `infra/terraform/terraform.tfvars` from the example, set the published image and a unique local demo password, then run `terraform -chdir=infra/terraform init` and `terraform -chdir=infra/terraform apply`.
3. Read the Terraform URL with `terraform -chdir=infra/terraform output -raw local_access_url`, then open <http://localhost:8080>.
4. Inspect `kubectl -n rocketbench get pods,svc,pvc` and `kubectl -n rocketbench logs deployment/rocketbench`.

Terraform state includes the Kubernetes Secret value. Keep local state private and out of Git; use a protected remote backend if the project moves beyond a local demo.

## Roll back

- Kubernetes: run `kubectl -n rocketbench rollout undo deployment/rocketbench`, then check `kubectl -n rocketbench rollout status deployment/rocketbench`.
- Compose: check out the previous Git commit and run `docker compose up --build -d`.
- Database schema: this prototype creates its one table at startup and has no migration framework. Back up the PostgreSQL volume before schema changes.

## First three checks when it stops working

1. `kubectl -n rocketbench get pods,svc,endpoints,pvc` — look for failed readiness, missing endpoints, or an unbound database volume.
2. `kubectl -n rocketbench logs deployment/rocketbench --all-pods=true` and `kubectl -n rocketbench logs statefulset/postgres` — check database connectivity, startup, and image errors.
3. `kubectl -n rocketbench describe pod <pod-name>` — check events, probe failures, scheduling, and resource limits. Then verify `GET http://localhost:8080/health/ready` through the NodePort Service.

## Failover demo and teardown

Run `./scripts/failover-demo.ps1` in a terminal against the NodePort Service. In a second terminal, delete one app pod with `kubectl -n rocketbench delete pod <one-rocketbench-pod>`. The Deployment should recreate the pod while its peer serves traffic. The script writes timestamped requests and an approximate outage interval to `failover-results.csv`; attach that output or record the screen and report the measured gap.

After the demo, run `terraform -chdir=infra/terraform destroy`, capture the output, then run `./scripts/kind-down.ps1`. Namespace removal deletes the local PVC and demo data.

