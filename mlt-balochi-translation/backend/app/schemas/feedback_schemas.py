from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, Field, field_validator

IssueCategory = Literal[
    "wrong_translation",
    "grammar_error", 
    "missing_word",
    "extra_word",
    "wrong_direction",
    "other",
    "positive",
]


class FeedbackCreate(BaseModel):
    """Payload sent by the frontend when a user reports a mistake."""

    input_text: str = Field(..., min_length=1, max_length=2000)
    output_text: str = Field(..., min_length=1, max_length=2000)
    user_correction: str = Field(..., min_length=1, max_length=2000)
    issue_category: IssueCategory = Field(default="other")

    @field_validator("input_text", "output_text", "user_correction")
    @classmethod
    def validate_not_empty(cls, v: str) -> str:
        stripped = v.strip()
        if not stripped:
            raise ValueError("Field cannot be empty or only whitespace")
        return stripped


class FeedbackResponse(BaseModel):
    """Shape returned to the client after a successful submission."""

    id: int
    input_text: str
    output_text: str
    user_correction: str
    issue_category: str
    created_at: datetime

    model_config = {"from_attributes": True}


class FeedbackUpdate(BaseModel):
    """Admin-only: approve or reject a feedback entry."""

    is_approved: bool
    admin_notes: Optional[str] = Field(default=None, max_length=500)