"""
Balóchi-Látini AI Translation API
===================================

Environment variables / secrets (set in Replit Secrets):
  HF_TOKEN      — Hugging Face API token for the translation model
  DATABASE_URL  — PostgreSQL connection string, e.g.
                  postgresql://user:pass@host:5432/dbname
"""

import asyncio
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, status, Depends, UploadFile, File
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from pydantic import ValidationError
from sqlalchemy.exc import OperationalError, SQLAlchemyError
from PIL import Image
import io

from app.api.endpoints import feedback as feedback_router
from app.api.endpoints import auth as auth_router
from app.api.endpoints import conversations as conversations_router
from app.core.database import engine
from app.models.models import Base
from services.translator import translator_service # type: ignore
from services.ocr import ocr_service # type: ignore


# Configure basic logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize database and services on startup."""
    max_retries = 5
    retry_delay_seconds = 5
    for i in range(max_retries):
        try:
            Base.metadata.create_all(bind=engine)
            logger.info("Database tables created successfully.")
            break
        except OperationalError as e:
            logger.warning(f"Attempt {i+1}/{max_retries}: Database connection failed. Retrying in {retry_delay_seconds} seconds... Error: {e}")
            if i == max_retries - 1:
                logger.error("Max retries reached. Database table creation failed.")
                raise # Re-raise if all retries fail
            await asyncio.sleep(retry_delay_seconds)
        except SQLAlchemyError as e:
            logger.error(f"Attempt {i+1}/{max_retries}: An unexpected database error occurred during table creation. Error: {e}")
            if i == max_retries - 1:
                logger.error("Max retries reached. Database table creation failed.")
                raise
            await asyncio.sleep(retry_delay_seconds)

    yield

app = FastAPI(
    title="Balóchi-Látini AI Translation API",
    description=(
        "AI-powered bidirectional translation between English and Balochi "
        "(Latin script) powered by a MarianMT model on Hugging Face."
    ),
    version="2.0.0",
    lifespan=lifespan,
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Exception handlers
@app.exception_handler(RequestValidationError)
@app.exception_handler(ValidationError)
async def validation_error_handler(request: Request, exc: Exception):
    logger.warning(f"Validation error for request to {request.url.path}: {exc.errors() if hasattr(exc, 'errors') else str(exc)}")
    errors = exc.errors() if hasattr(exc, "errors") else [{"msg": str(exc)}]
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={"status": "error", "detail": errors},
    )


@app.exception_handler(SQLAlchemyError)
async def db_error_handler(request: Request, exc: SQLAlchemyError):
    logger.exception(f"Database error occurred during request to {request.url.path}")
    return JSONResponse(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        content={
            "status": "error",
            "message": f"A database error occurred: {str(exc)}",
        },
    )


@app.exception_handler(Exception)
async def generic_error_handler(request: Request, exc: Exception):
    logger.exception(f"Unhandled exception occurred during request to {request.url.path}")
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"status": "error", "message": str(exc)},
    )


# Include routers
# Authentication and Persistent Conversations are disabled for now
# app.include_router(auth_router.router)
app.include_router(feedback_router.router)
# app.include_router(conversations_router.router)


# Health endpoints
@app.get("/", tags=["Health"])
async def root():
    return {"message": "Balóchi-Látini AI Translation API is running."}


@app.get("/status", tags=["Health"])
async def status_check():
    translator_ready = all(
        direction in translator_service._models
        and direction in translator_service._tokenizers
        for direction in ["en", "bal"]
    )
    ocr_ready = ocr_service._model is not None and ocr_service._processor is not None

    return {
        "translator_ready": translator_ready,
        "translator_errors": translator_service._load_errors,
        "ocr_ready": ocr_ready,
        "ocr_errors": ocr_service._load_error,
    }


# Translation schemas
class TranslationRequest(BaseModel):
    text: str
    direction: str


class TranslationResponse(BaseModel):
    status: str
    result: str | None = None
    message: str | None = None


# Translation endpoint
@app.post("/translate", response_model=TranslationResponse, tags=["Translation"])
async def translate_text(request: TranslationRequest):
    """
    Direct translation (no persistence).
    direction = "bal" → English input → Balochi (Latin) output
    direction = "en"  → Balochi input → English output
    """
    try:
        result = translator_service.translate(request.text, request.direction)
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

# OCR schemas
class OCRResponse(BaseModel):
    status: str
    text: str | None = None
    message: str | None = None

# OCR endpoint
@app.post("/ocr", response_model=OCRResponse, tags=["OCR"])
async def ocr_image(file: UploadFile = File(...)):
    """
    Performs OCR on an uploaded image.
    """
    try:
        image_data = await file.read()
        image = Image.open(io.BytesIO(image_data)).convert("RGB")
        
        recognized_text = ocr_service.recognize_text(image)
        return {"status": "success", "text": recognized_text}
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
    except Exception as exc:
        logger.exception(f"Error during OCR processing: {exc}")
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={"status": "error", "message": "Failed to process image for OCR."},
        )