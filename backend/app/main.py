"""
ZobánAI — Balochi-Latain AI Translation API
============================================

Environment variables / secrets (set in Replit Secrets):
  HF_TOKEN      — Hugging Face API token for the translation model
  DATABASE_URL  — PostgreSQL connection string, e.g.
                  postgresql://user:pass@host:5432/dbname
                  Falls back to SQLite (./dev.db) when not set.
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import ValidationError
from sqlalchemy.exc import SQLAlchemyError

from app.api.endpoints import feedback as feedback_router
from app.core.database import engine
from app.models.models import Base
from services.translator import translator_service


# ---------------------------------------------------------------------------
# Lifespan: create DB tables on startup
# ---------------------------------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Create all tables that do not yet exist on first boot."""
    Base.metadata.create_all(bind=engine)
    yield


# ---------------------------------------------------------------------------
# App factory
# ---------------------------------------------------------------------------

app = FastAPI(
    title="Balochi-Latain AI Translation API",
    description=(
        "AI-powered bidirectional translation between English and Balochi "
        "(Latin script) powered by a fine-tuned MarianMT model on Hugging Face."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

# ---------------------------------------------------------------------------
# CORS — allow the Vite dev server and any Replit preview domain
# ---------------------------------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],   # Tighten to specific domains before going to prod
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Global exception handlers
# ---------------------------------------------------------------------------

@app.exception_handler(RequestValidationError)
@app.exception_handler(ValidationError)
async def validation_error_handler(request: Request, exc: Exception):
    errors = exc.errors() if hasattr(exc, "errors") else [{"msg": str(exc)}]
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={"status": "error", "detail": errors},
    )


@app.exception_handler(SQLAlchemyError)
async def db_error_handler(request: Request, exc: SQLAlchemyError):
    return JSONResponse(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        content={
            "status": "error",
            "message": "A database error occurred. Please try again later.",
        },
    )


@app.exception_handler(Exception)
async def generic_error_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"status": "error", "message": str(exc)},
    )


# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------

app.include_router(
    feedback_router.router,
    prefix="/feedback",
    tags=["Feedback"],
)


# ---------------------------------------------------------------------------
# Translation endpoint (dependency-injected translator service)
# ---------------------------------------------------------------------------

from pydantic import BaseModel  # noqa: E402  (grouped with route code)


class TranslationRequest(BaseModel):
    text: str
    direction: str  # "en" → produce English output; "bal" → produce Balochi output


class TranslationResponse(BaseModel):
    status: str
    result: str | None = None
    message: str | None = None


def get_translator():
    """Dependency that returns the singleton translator service."""
    return translator_service


@app.get("/", tags=["Health"])
async def root():
    return {"message": "Balochi-Latain AI Translation API is running."}


@app.get("/status", tags=["Health"])
async def status_check():
    """Returns whether the translation model is loaded and ready."""
    ready = (
        translator_service._model is not None
        and translator_service._tokenizer is not None
        and translator_service._load_error is None
    )
    return {
        "ready": ready,
        "error": translator_service._load_error,
    }


@app.post("/translate", response_model=TranslationResponse, tags=["Translation"])
async def translate_text(
    request: TranslationRequest,
    translator=__import__("fastapi", fromlist=["Depends"]).Depends(get_translator),
):
    """
    Translate text using the Hugging Face Inference API.

    - direction = "bal" → translate English input into Balochi (Latin script)
    - direction = "en"  → translate Balochi input into English
    """
    try:
        result = translator.translate(request.text, request.direction)
        return {"status": "success", "result": result}
    except ValueError as exc:
        return JSONResponse(
            status_code=status.HTTP_400_BAD_REQUEST,
            content={"status": "error", "message": str(exc)},
        )
    except EnvironmentError as exc:
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={"status": "error", "message": str(exc)},
        )
    except RuntimeError as exc:
        return JSONResponse(
            status_code=status.HTTP_502_BAD_GATEWAY,
            content={"status": "error", "message": str(exc)},
        )
