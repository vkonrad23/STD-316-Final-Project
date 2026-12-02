import pytest

from app.model import ConceptInputs, score_band, score_concept


def test_equal_inputs_keep_the_same_weighted_score() -> None:
    concept = ConceptInputs(50, 50, 50, 50, 50)

    assert score_concept(concept) == 50


def test_higher_input_increases_comparison_score() -> None:
    baseline = ConceptInputs(50, 50, 50, 50, 50)
    improved = ConceptInputs(60, 50, 50, 50, 50)

    assert score_concept(improved) > score_concept(baseline)


def test_inputs_outside_normalized_range_are_rejected() -> None:
    concept = ConceptInputs(101, 50, 50, 50, 50)

    with pytest.raises(ValueError, match="between 0 and 100"):
        score_concept(concept)


@pytest.mark.parametrize(
    ("score", "expected"),
    [(90, "Promising concept"), (70, "Worth comparing"), (40, "Needs a rethink")],
)
def test_score_band(score: float, expected: str) -> None:
    assert score_band(score) == expected

