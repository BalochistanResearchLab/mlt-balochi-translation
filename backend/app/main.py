"""
Balóchi-Látini AI Translation API
===================================

Environment variables / secrets (set in Replit Secrets):
  HF_TOKEN      — Hugging Face API token for the translation model
  DATABASE_URL  — PostgreSQL connection string, e.g.
                  postgresql://user:pass@host:5432/dbname
                  Falls back to SQLite (./test.db) when not set.
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ValidationError
from sqlalchemy.exc import SQLAlchemyError

from app.api.endpoints import feedback as feedback_router
from app.api.endpoints import auth as auth_router
from app.api.endpoints import conversations as conversations_router
from app.core.database import engine
from app.models.models import Base
from services.translator import translator_service


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Create all tables that do not yet exist on first boot.
    Note: This does not handle schema updates for existing tables.
    """
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="Balóchi-Látini AI Translation API",
    description=(
        "AI-powered bidirectional translation between English and Balochi "
        "(Latin script) powered by a fine-tuned MarianMT model on Hugging Face."
    ),
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(RequestValidationError)
@app.exception_handler(ValidationError)
async def validation_error_handler(request: Request, exc: Exception):
    errors = exc.errors() if hasattr(exc, "errors") else [{"msg": str(exc)}]
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={"status": "error", "detail": errors},
    )


# @app.exception_handler(SQLAlchemyError) # Commented out to reveal underlying error
# async def db_error_handler(request: Request, exc: SQLAlchemyError):
#     return JSONResponse(
#         status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
#         content={
#             "status": "error",
#             "message": "A database error occurred. Please try again later.",
#         },
#     )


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
    auth_router.router,
    prefix="/auth",
    tags=["Auth"],
)

app.include_router(
    feedback_router.router,
    prefix="/feedback",
    tags=["Feedback"],
)

app.include_router(
    conversations_router.router,
    prefix="/conversations",
    tags=["Conversations"],
)


# ---------------------------------------------------------------------------
# Health / status
# ---------------------------------------------------------------------------

@app.get("/", tags=["Health"])
async def root():
    return {"message": "Balóchi-Látini AI Translation API is running."}


@app.get("/status", tags=["Health"])
async def status_check():
    ready = (
        translator_service._model is not None
        and translator_service._tokenizer is not None
        and translator_service._load_error is None
    )
    return {"ready": ready, "error": translator_service._load_error}


# ---------------------------------------------------------------------------
# Direct translation endpoint (kept for backward compatibility)
# ---------------------------------------------------------------------------

class TranslationRequest(BaseModel):
    text: str
    direction: str


class TranslationResponse(BaseModel):
    status: str
    result: str | None = None
    message: str | None = None


def get_translator():
    return translator_service


@app.post("/translate", response_model=TranslationResponse, tags=["Translation"])
async def translate_text(
    request: TranslationRequest,
    translator=__import__("fastapi", fromlist=["Depends"]).Depends(get_translator),
):
    """
    Direct translation (no persistence).
    direction = "bal" → English input → Balochi (Latin) output
    direction = "en"  → Balochi input → English output
    """
    try:
        result = translator.translate(request.text, request.direction)
        return {"status": "success", "result": result}
    except ValueError as exc:
        return JSONResponse(
            status_code=status.HTTP_400_BAD_REQUEST,
            content={"status": "error", "message": str(exc)},
        )
    except (EnvironmentError, RuntimeError) as exc:
        return JSONResponse(
            status_code=status.HTTP_502_BAD_GATEWAY,
            content={"status": "error", "message": str(exc)},
        )