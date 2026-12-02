# RocketBench DevOps project report

## Product definition and architecture

RocketBench is an independent educational concept-comparison prototype for propulsion teams. It accepts five normalized analyst ratings, computes a weighted score, and stores evaluations in PostgreSQL. The score is not a physical engine simulation and cannot support engineering or flight decisions. See [product-definition.md](product-definition.md) and the architecture diagram in the repository README.

## Deployment track and choices

**Selected track: local Kubernetes with kind.** A three-node cluster avoids cloud spend and supports a live replica-failure demonstration. Terraform manages the namespace, ConfigMap, Secret, app Deployment and Service, and PostgreSQL StatefulSet, Service and PVC. The API has two replicas with preferred pod anti-affinity; PostgreSQL is one StatefulSet replica and remains a named single point of failure.

The application uses Python 3.12 slim as its runtime base, a separate wheel-building stage, and a non-root UID. Compose provides a one-command app plus PostgreSQL environment. The app requests 100m CPU and 128 MiB, with 500m CPU and 256 MiB limits. These are small demo starting values and should be revised against observed metrics.

The rebuilt local image measured **209 MB** with `docker image ls devopsfinalproject-app`. The image uses `python:3.12-slim`; wheels are built in a separate stage, pip's cache is disabled, the wheel directory is removed from the runtime stage, and only the application source is copied into the final image.

Local checks with the available Python 3.11.9 interpreter: Ruff passed for `app` and `tests`; pytest passed **6 tests**. The GitHub Actions workflow independently ran the same checks on Python 3.12 and passed on `main`.

## Source control and CI/CD evidence

Repository: [vkonrad23/STD-316-Final-Project](https://github.com/vkonrad23/STD-316-Final-Project).

- Pull request with the controlled CI failure and its correction: [PR #1](https://github.com/vkonrad23/STD-316-Final-Project/pull/1). A deliberately incorrect expected score of 49 caused the unit-test job to fail; the fix restored the expected weighted score of 50. The substantive [author self-review comment](https://github.com/vkonrad23/STD-316-Final-Project/pull/1#issuecomment-7358930234) is not represented as an independent human approval.
- Red run: [Actions run 46971248036](https://github.com/vkonrad23/STD-316-Final-Project/actions/runs/46971248036). The test failed as intended, the JUnit report upload succeeded, and the image job was skipped.
- Green run on `main`: [Actions run 46971079455](https://github.com/vkonrad23/STD-316-Final-Project/actions/runs/46971079455). Lint, tests and the GHCR image build/push all passed. The corrected PR checks also passed in [run 46971359512](https://github.com/vkonrad23/STD-316-Final-Project/actions/runs/46971359512).
- Published image: `ghcr.io/vkonrad23/std-316-final-project:latest`. An anonymous pull succeeded; `docker image ls` reported **209 MB**.
- The failed-run JUnit artifact is included at [ci-red-report/test-results.xml](evidence/ci-red-report/test-results.xml).

Do not present the workflow as having passed until a green run is visible on `main`. The workflow runs lint and unit checks, uploads the JUnit report even on failure, and only publishes to GHCR from `main` after both checks pass.

## Infrastructure and availability evidence

- Terraform plan showing **No changes** on a re-run: [terraform-no-changes.txt](evidence/terraform-no-changes.txt).
- Terraform no-op apply: [terraform-final-apply.txt](evidence/terraform-final-apply.txt). Teardown: [terraform-destroy.txt](evidence/terraform-destroy.txt) (`Destroy complete! Resources: 8 destroyed.`). The kind cluster was also deleted; no Terraform state or kind cluster remains.
- Successful runtime deployment from the public GHCR image: [ghcr-deployment.txt](evidence/ghcr-deployment.txt).
- Local Compose smoke test: [local-compose.txt](evidence/local-compose.txt); both app and database reported healthy, both health routes returned 200, and saved evaluations loaded.
- Pod deletion failover evidence: [failover-observation.txt](evidence/failover-observation.txt) and the request-by-request [CSV](evidence/failover-results.csv).
- Measured request interruption: Deleted one RocketBench pod at 21:06:12 UTC while polling `/health/ready` every 250 ms. **107/107 samples returned HTTP 200** over approximately 30 seconds; mean latency was 22.1 ms, maximum 148 ms. No failed request was observed at this sampling interval, so observed interruption was 0 seconds (measurement resolution: 250 ms). Kubernetes recreated the pod and both replicas were Ready afterwards.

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
