from datetime import datetime
from typing import List, Optional
from enum import Enum

from pydantic import BaseModel, Field, field_validator


class Direction(str, Enum):
    BALOCHI = "bal"
    ENGLISH = "en"


class MessageOut(BaseModel):
    id: int
    conversation_id: int
    role: str
    text: str
    direction: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class ConversationSummary(BaseModel):
    id: int
    title: str
    created_at: datetime
    updated_at: datetime
    message_count: int = 0
    preview: Optional[str] = None

    model_config = {"from_attributes": True}


class ConversationDetail(BaseModel):
    id: int
    title: str
    created_at: datetime
    updated_at: datetime
    messages: List[MessageOut] = []

    model_config = {"from_attributes": True}


class ConversationCreate(BaseModel):
    title: str = Field(default="New Chat", max_length=200, min_length=1)


class ConversationRename(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    
    @field_validator("title")
    @classmethod
    def validate_title(cls, v: str) -> str:
        stripped = v.strip()
        if not stripped:
            raise ValueError("Title cannot be empty")
        return stripped


class ConversateTranslateRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=5000)
    direction: Direction
    
    @field_validator("text")
    @classmethod
    def validate_text(cls, v: str) -> str:
        stripped = v.strip()
        if not stripped:
            raise ValueError("Text cannot be empty")
        return stripped


class ConversationTranslateResponse(BaseModel):
    user_message: MessageOut
    assistant_message: MessageOut
    title: str
    title_updated: bool

    model_config = {"from_attributes": True}