"""
Pydantic schemas for the feedback / correction system.

Each submission captures the full translation pair plus the user's
correction and a category so the dataset can be filtered later.
"""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

IssueCategory = Literal[
    "wrong_translation",
    "grammar_error",
    "missing_word",
    "extra_word",
    "wrong_direction",
    "other",
    "positive", # Added "positive" as a valid category
]


class FeedbackCreate(BaseModel):
    """Payload sent by the frontend when a user reports a mistake."""

    input_text: str = Field(
        ...,
        min_length=1,
        max_length=2000,
        description="The original text that was submitted for translation.",
    )
    output_text: str = Field(
        ...,
        min_length=1,
        max_length=2000,
        description="The AI-generated translation shown to the user.",
    )
    user_correction: str = Field(
        ...,
        min_length=1,
        max_length=2000,
        description="The correct translation as supplied by the user.",
    )
    issue_category: IssueCategory = Field(
        default="other",
        description="Category of the translation error.",
    )


class FeedbackResponse(BaseModel):
    """Shape returned to the client after a successful submission."""

    id: int
    input_text: str
    output_text: str
    user_correction: str
    issue_category: str
    created_at: datetime

    class Config:
        from_attributes = True


class FeedbackUpdate(BaseModel):
    """Admin-only: approve or reject a feedback entry."""

    is_approved: bool