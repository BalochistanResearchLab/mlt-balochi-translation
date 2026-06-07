from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel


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
    title: str = "New Chat"


class ConversationRename(BaseModel):
    title: str


class ConversateTranslateRequest(BaseModel):
    text: str
    direction: str  # "bal" → output Balochi; "en" → output English


class ConversationTranslateResponse(BaseModel):
    user_message: MessageOut
    assistant_message: MessageOut
    title: str
    title_updated: bool
