from pydantic import BaseModel
from datetime import datetime

class FeedbackCreate(BaseModel):
    translation_id: int
    original_text: str
    corrected_text: str

class FeedbackResponse(BaseModel):
    id: int
    user_id: int
    translation_id: int
    original_text: str
    corrected_text: str
    is_approved: bool
    timestamp: datetime

    class Config:
        from_attributes = True

class FeedbackUpdate(BaseModel):
    is_approved: bool