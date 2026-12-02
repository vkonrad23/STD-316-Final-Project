"""An intentionally abstract score for comparing early engine concepts."""

from dataclasses import dataclass


@dataclass(frozen=True)
class ConceptInputs:
    thermal_effectiveness: float
    mass_efficiency: float
    reliability_readiness: float
    reuse_readiness: float
    manufacturability: float


WEIGHTS = {
    "thermal_effectiveness": 0.30,
    "mass_efficiency": 0.25,
    "reliability_readiness": 0.20,
    "reuse_readiness": 0.15,
    "manufacturability": 0.10,
}


def score_concept(inputs: ConceptInputs) -> float:
    """Return a 0-100 weighted trade-study score from normalized 0-100 inputs."""
    values = vars(inputs)
    if any(not 0 <= value <= 100 for value in values.values()):
        raise ValueError("Every concept input must be between 0 and 100")
    return round(sum(values[key] * weight for key, weight in WEIGHTS.items()), 1)


def score_band(score: float) -> str:
    """Provide a descriptive band for this toy model's comparative score."""
    if score >= 80:
        return "Promising concept"
    if score >= 60:
        return "Worth comparing"
    return "Needs a rethink"

