"""HTTP API and lightweight web UI for the RocketBench prototype."""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, field_validator

from app import database
from app.model import ConceptInputs, score_band, score_concept

INDEX_FILE = Path(__file__).parent / "static" / "index.html"


class EvaluationRequest(BaseModel):
    design_name: str = Field(min_length=1, max_length=60)
    thermal_effectiveness: float = Field(ge=0, le=100)
    mass_efficiency: float = Field(ge=0, le=100)
    reliability_readiness: float = Field(ge=0, le=100)
    reuse_readiness: float = Field(ge=0, le=100)
    manufacturability: float = Field(ge=0, le=100)

    @field_validator("design_name")
    @classmethod
    def normalize_design_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Concept label cannot be blank")
        return value


@asynccontextmanager
async def lifespan(_: FastAPI):
    database.wait_for_database()
    yield


app = FastAPI(
    title="RocketBench Concept Explorer",
    description="A toy, normalized trade-study model for comparing engine concepts.",
    version="1.0.0",
    lifespan=lifespan,
)
app.mount("/static", StaticFiles(directory=Path(__file__).parent / "static"), name="static")


@app.get("/", include_in_schema=False)
def home() -> FileResponse:
    return FileResponse(INDEX_FILE)


@app.get("/health/live", tags=["operations"])
def liveness() -> dict[str, str]:
    return {"status": "alive"}


@app.get("/health/ready", tags=["operations"])
def readiness() -> dict[str, str]:
    try:
        with database.connect() as connection:
            connection.execute("SELECT 1")
    except Exception as error:
        raise HTTPException(status_code=503, detail="Database is unavailable") from error
    return {"status": "ready"}


@app.post("/api/evaluations", status_code=201, tags=["trade studies"])
def create_evaluation(request: EvaluationRequest) -> dict:
    inputs = request.model_dump(exclude={"design_name"})
    try:
        score = score_concept(ConceptInputs(**inputs))
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    return database.save_evaluation(request.design_name, inputs, score, score_band(score))


@app.get("/api/evaluations", tags=["trade studies"])
def evaluations() -> list[dict]:
    return database.list_evaluations()


@app.get("/api/evaluations/{evaluation_id}", tags=["trade studies"])
def evaluation(evaluation_id: int) -> dict:
    record = database.get_evaluation(evaluation_id)
    if record is None:
        raise HTTPException(status_code=404, detail="Evaluation not found")
    return record

