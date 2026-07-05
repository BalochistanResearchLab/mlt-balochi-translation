from pydantic import BaseModel, Field, field_validator
from datetime import datetime
from typing import Optional
from enum import Enum

class Direction(str, Enum):
    BALOCHI = "bal"
    ENGLISH = "en"

class TranslationCreate(BaseModel):
    source_text: str = Field(..., min_length=1, max_length=5000)
    direction: Direction = Field(default=Direction.BALOCHI)
    
    @field_validator("source_text")
    @classmethod
    def validate_source_text(cls, v: str) -> str:
        stripped = v.strip()
        if not stripped:
            raise ValueError("Source text cannot be empty")
        return stripped
    
    model_config = {"from_attributes": True}


class TranslationResponse(BaseModel):
    id: int
    user_id: Optional[int] = None
    source_text: str
    translated_text: str
    direction: Optional[str] = None
    timestamp: datetime

    model_config = {"from_attributes": True}