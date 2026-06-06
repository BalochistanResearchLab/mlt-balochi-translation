from pydantic import BaseModel
from datetime import datetime
from typing import Optional # Import Optional

class TranslationCreate(BaseModel):
    source_text: str

class TranslationResponse(BaseModel):
    id: int
    user_id: Optional[int] # Made user_id optional
    source_text: str
    translated_text: str
    timestamp: datetime

    class Config:
        from_attributes = True