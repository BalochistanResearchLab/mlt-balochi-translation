from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from pydantic import BaseModel, ValidationError
from fastapi.middleware.cors import CORSMiddleware

from services.translator import translator_service # Import the globally instantiated translator

# --- FastAPI App Initialization ---
app = FastAPI(
    title="ZobánAI API",
    description="AI-powered English ↔ Balochi Translation Service",
    version="0.1.0",
)

# --- CORS Configuration ---
origins = [
    "http://localhost:5173",  # Your frontend URL
    "http://127.0.0.1:5173",
    "http://localhost:8000", # Allow backend to talk to itself if needed
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Pydantic Models ---
class TranslationRequest(BaseModel):
    text: str
    direction: str # "en" for English output, "bal" for Balochi output

class TranslationResponse(BaseModel):
    status: str
    result: str | None = None
    message: str | None = None

# --- Exception Handlers ---
@app.exception_handler(RequestValidationError)
@app.exception_handler(ValidationError)
async def validation_exception_handler(request: Request, exc: ValidationError):
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={"detail": exc.errors()},
    )

# --- Routes ---
@app.get("/")
async def root():
    return {"message": "Welcome to the ZobánAI Translation API"}

@app.post("/translate", response_model=TranslationResponse)
async def translate_text_route(request: TranslationRequest):
    try:
        translated_text = translator_service.translate(request.text, request.direction)
        return {"status": "success", "result": translated_text}
    except ValueError as ve:
        return JSONResponse(
            status_code=status.HTTP_400_BAD_REQUEST,
            content={"status": "error", "message": str(ve)}
        )
    except Exception as e:
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={"status": "error", "message": f"Translation failed: {e}"}
        )

# --- Placeholder for other routes (auth, feedback) if they are to be re-added later ---
# Note: The original auth, feedback, and translate routers are removed.
# If you need authentication or feedback, they need to be re-implemented
# following this new pattern or integrated as separate modules.
