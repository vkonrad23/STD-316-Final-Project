# Product definition: RocketBench

## Product and users

RocketBench is a small concept-trade-study workspace imagined for SpaceX propulsion concept studies. In this project scenario, the users are propulsion engineers and program leads who want to compare early engine concepts using the same visible assumptions. The coursework prototype is independent, uses no company data, and is not affiliated with SpaceX.

## Core entities

- **Concept** — a short label for one candidate configuration.
- **Trade-study inputs** — five normalized ratings: thermal effectiveness, mass efficiency, reliability readiness, reuse readiness, and manufacturability.
- **Evaluation** — the saved input set, weighted comparative score, score band, and timestamp.
- **Model version** — the scoring weights and rules used to produce an evaluation.

## Business impact of an outage

If RocketBench is unavailable for an hour during a design review, engineers lose the shared comparison history and may spend review time rebuilding spreadsheet scenarios. This prototype is not flight-critical; the plausible business cost is delayed review and duplicated analysis, which justifies reproducible builds, saved results, health checks, and a resilient web tier without pretending the model itself controls a vehicle.

## Implemented operations

1. Submit a normalized concept and persist its weighted score.
2. List recent evaluations and retrieve an evaluation by ID.
3. Check application liveness and database-backed readiness.

## Model scope

The score is a transparent weighted average of analyst-entered 0–100 ratings. It is deliberately synthetic. It does not calculate thrust, propellant flow, chamber or nozzle geometry, materials, thermal loads, structural margins, or flight performance. It cannot establish safety or feasibility and is unsuitable for engineering or operational decisions.

