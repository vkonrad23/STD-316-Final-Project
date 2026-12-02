# RocketBench

RocketBench is a small DevOps course project: an independent, educational concept-comparison app imagined for SpaceX propulsion concept studies. Its normalized ratings and weighted score are synthetic. The app does **not** model physical engine performance, establish feasibility or safety, or support flight decisions; it is not affiliated with SpaceX and uses no company data.

The page includes a generic, not-to-scale 3D exterior. Buttons adjust relative chamber/nozzle proportions or switch to exploded/cutaway views; none of those visual changes affect saved scores. The viewer loads a version-pinned Three.js module from jsDelivr, so a browser needs access to that CDN for the 3D view.

The project demonstrates a Python API and browser UI, PostgreSQL persistence, a non-root multi-stage container, local Compose, GitHub Actions CI/CD, Terraform-managed Kubernetes resources, and a local multi-node kind deployment.

## Run locally

Requirements: Docker Desktop with Compose, or Python 3.12 plus PostgreSQL.

```powershell
Copy-Item .env.example .env
# Edit .env and set a local demo password made of URL-safe characters.
docker compose up --build -d
```

Open [http://localhost:8080](http://localhost:8080). The readiness endpoint is [http://localhost:8080/health/ready](http://localhost:8080/health/ready); the liveness endpoint is [http://localhost:8080/health/live](http://localhost:8080/health/live). Stop the stack with `docker compose down`. Add `-v` only if you intend to remove the saved local database volume.

For Python development without Docker, create a virtual environment, install `requirements-dev.txt`, set `DATABASE_URL`, start PostgreSQL, then run `uvicorn app.main:app --reload`. The model functions are isolated in `app/model.py`.

## Architecture

```mermaid
flowchart LR
    User[Reviewer / analyst] -->|HTTP| Svc[Kubernetes Service]
    Svc --> App1[FastAPI replica 1]
    Svc --> App2[FastAPI replica 2]
    App1 -->|normalized ratings| DB[(PostgreSQL StatefulSet)]
    App2 -->|saved comparisons| DB
    PVC[(1 Gi PVC)] --- DB
    GH[GitHub Actions] -->|green checks, then image| GHCR[GHCR]
    GHCR --> App1
    GHCR --> App2
    TF[Terraform] -->|namespace, config, secret, deployment, service, DB| K8s[kind cluster: 1 control plane + 2 workers]
```

The application has two replicas and preferred anti-affinity across kind worker nodes. The database has one replica and one persistent volume, so it remains a single point of failure. The local cluster and host machine are also single points of failure. This is a demonstration of web-tier failover, not a production HA database design.

## Run the local Kubernetes track

Use PowerShell on Windows (or the `.sh` equivalents from WSL/Git Bash). Install kind, kubectl, and Terraform first.

1. Create the cluster: `./scripts/kind-up.ps1`.
2. The `main` workflow publishes `ghcr.io/vkonrad23/std-316-final-project:latest` to GHCR. This package is public and was verified with an anonymous pull.
3. Copy `infra/terraform/terraform.tfvars.example` to `infra/terraform/terraform.tfvars`. Replace the image with your GHCR image and use a unique local password made of URL-safe characters.
4. Run `terraform -chdir=infra/terraform init`, `terraform -chdir=infra/terraform plan`, then `terraform -chdir=infra/terraform apply`.
5. Open the Terraform output `local_access_url` at [http://localhost:8080](http://localhost:8080).
6. Inspect placement with `kubectl -n rocketbench get pods -o wide`. To demonstrate availability through the NodePort Service, run `./scripts/failover-demo.ps1` in one terminal, delete one RocketBench pod in another, and save the recorded request results and observed interruption.
7. Save a second plan showing `No changes`, the failover evidence and elapsed time, and the output from `terraform -chdir=infra/terraform destroy`. Delete the cluster with `./scripts/kind-down.ps1`.

Terraform manages the Kubernetes resources and keeps the password out of Git. Terraform state still contains secret data, so keep the local state private. `k8s/` contains matching portable Kubernetes manifests; the Terraform configuration is the deployment source of truth and creates the Secret from your local variable.

## CI/CD

`.github/workflows/pipeline.yml` runs lint and unit checks on every push and pull request. The image build waits for both checks; it uses the GitHub Actions cache, uploads a JUnit test report even after failure, and pushes to GHCR only for a push to `main`.

Repository: [vkonrad23/STD-316-Final-Project](https://github.com/vkonrad23/STD-316-Final-Project).

- Required green workflow on `main`: [run 46971079455](https://github.com/vkonrad23/STD-316-Final-Project/actions/runs/46971079455). Lint, tests and GHCR publish passed.
- Demonstration red run: [run 46971248036](https://github.com/vkonrad23/STD-316-Final-Project/actions/runs/46971248036). The intentionally incorrect score expectation failed the tests; the report artifact uploaded and the image job was skipped.
- Corrected PR checks: [run 46971359512](https://github.com/vkonrad23/STD-316-Final-Project/actions/runs/46971359512).
- Pull request and correction history: [PR #1](https://github.com/vkonrad23/STD-316-Final-Project/pull/1).
- The PR has an [author self-review comment](https://github.com/vkonrad23/STD-316-Final-Project/pull/1#issuecomment-7358930234); it is not an independent reviewer approval.

The published image is `ghcr.io/vkonrad23/std-316-final-project:latest`. Its measured local size is 209 MB. The [project report](docs/project-report.md) links to the [no-change plan](docs/evidence/terraform-no-changes.txt), [destroy output](docs/evidence/terraform-destroy.txt), [GHCR deployment](docs/evidence/ghcr-deployment.txt), and [pod failover results](docs/evidence/failover-observation.txt).

## Operations and project documents

- [Product definition](docs/product-definition.md)
- [Runbook](docs/runbook.md)
- [Project report and evidence checklist](docs/project-report.md)
- API schema: `/docs` when the app is running

The CI-published image was pulled from GHCR and measured at **209 MB** with `docker image ls`. The Python 3.12 slim runtime, wheel-only build stage, disabled pip cache, and removal of build wheels keep the runtime image smaller than a full Python base image.

## Limitations and cost

The local kind track has no cloud or cluster charge; the estimate is **$0/month incremental infrastructure cost**, excluding the developer machine's electricity and existing connectivity. Stop the cluster when it is not in use. The app has no authentication, the database has no replication or backup policy, and the concept score has no physical validation. Those limits are documented so the demo does not overstate what the prototype proves.
