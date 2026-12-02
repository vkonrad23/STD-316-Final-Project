# RocketBench DevOps project report

## Product definition and architecture

RocketBench is an independent educational concept-comparison prototype for propulsion teams. It accepts five normalized analyst ratings, computes a weighted score, and stores evaluations in PostgreSQL. The score is not a physical engine simulation and cannot support engineering or flight decisions. See [product-definition.md](product-definition.md) and the architecture diagram in the repository README.

## Deployment track and choices

**Selected track: local Kubernetes with kind.** A three-node cluster avoids cloud spend and supports a live replica-failure demonstration. Terraform manages the namespace, ConfigMap, Secret, app Deployment and Service, and PostgreSQL StatefulSet, Service and PVC. The API has two replicas with preferred pod anti-affinity; PostgreSQL is one StatefulSet replica and remains a named single point of failure.

The application uses Python 3.12 slim as its runtime base, a separate wheel-building stage, and a non-root UID. Compose provides a one-command app plus PostgreSQL environment. The app requests 100m CPU and 128 MiB, with 500m CPU and 256 MiB limits. These are small demo starting values and should be revised against observed metrics.

The rebuilt local image measured **209 MB** with `docker image ls devopsfinalproject-app`. The image uses `python:3.12-slim`; wheels are built in a separate stage, pip's cache is disabled, the wheel directory is removed from the runtime stage, and only the application source is copied into the final image.

Local checks on Python 3.12: Ruff passed for `app` and `tests`; pytest passed **6 tests** and produced `docs/evidence/pytest-report.xml`. The first local checks exposed one Ruff import-order issue and a pytest import-path issue; both were fixed. This local result is not a substitute for the required GitHub Actions red and green runs.

## Source control and CI/CD evidence

Repository URL: **TODO: add GitHub repository URL.**

- Reviewed pull request and substantive review comment: **TODO: add PR link and describe the review.**
- Red workflow run and the change that fixed it: **TODO: add failed run link and correction.**
- Green workflow run on `main` (required to pass): **TODO: add successful run link.**
- Registry image and measured image size: **TODO: add GHCR package/tag and `docker image ls` output.**

Do not present the workflow as having passed until a green run is visible on `main`. The workflow runs lint and unit checks, uploads the JUnit report even on failure, and only publishes to GHCR from `main` after both checks pass.

## Infrastructure and availability evidence

- Terraform plan showing **No changes** on a second plan: **TODO: attach terminal output.**
- Terraform destroy output: **TODO: attach terminal output.**
- Pod deletion failover recording or transcript: **TODO: attach evidence.**
- Measured request interruption: **TODO: report the observed duration and method.**

The app Service routes only to ready pods. Readiness checks the database; liveness checks the HTTP process. Preferred anti-affinity spreads replicas across nodes when the scheduler has capacity. Run the pod-deletion demonstration while sending repeated HTTP requests to measure what users would experience.

## Remaining single points of failure and limitations

The PostgreSQL database is a single pod and single PVC; losing the database stops writes and makes readiness fail. The kind control plane and the host machine are also single points of failure. The local cluster is a demonstration environment, not multi-zone production infrastructure. The database PVC has no backup or replication policy. Pod anti-affinity is preferred, so a constrained cluster may schedule both app replicas on one node. The scoring model is synthetic and has no physical validation.

## Cost estimate

Local kind and GHCR use no cluster or VM charge for this demonstration. Estimated incremental infrastructure cost is **$0/month**, excluding the electricity and internet already used by the developer's computer. The first cost reduction is to keep the cluster stopped or delete it when not presenting; no cloud workload is left running.

## Live demo outline (5–10 minutes)

1. Show the GitHub Actions workflow and its green `main` run, along with the uploaded test report.
2. Show the running pods on separate kind worker nodes and open RocketBench through the NodePort Service.
3. Score two concepts and show their persisted rows and model assumptions.
4. Start repeated health/API requests, delete one app pod, and report the measured interruption as Kubernetes replaces it.
5. Show the Terraform no-change plan and then demonstrate teardown evidence.

