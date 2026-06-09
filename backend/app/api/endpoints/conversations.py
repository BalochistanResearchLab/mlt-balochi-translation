"""
Conversation endpoints — ChatGPT-style persisted translation threads.

POST   /conversations/                  → create new conversation
GET    /conversations/                  → list all conversations
GET    /conversations/{id}/messages     → get messages for a conversation
PATCH  /conversations/{id}              → rename conversation
DELETE /conversations/{id}              → delete conversation + messages
POST   /conversations/{id}/translate    → translate + persist message pair
"""

from datetime import datetime
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.auth import get_current_user
from app.core.database import get_db
from app.models.models import Conversation, Message, User
from app.schemas.conversation_schemas import (
    ConversateTranslateRequest,
    ConversationCreate,
    ConversationRename,
    ConversationSummary,
    ConversationTranslateResponse,
    MessageOut,
)
from  services.translator import translator_service

router = APIRouter(prefix="/conversations", tags=["conversations"])


# ---------------------------------------------------------------------------
# Create conversation
# ---------------------------------------------------------------------------

@router.post(
    "/",
    response_model=ConversationSummary,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new conversation thread",
)
def create_conversation(
    payload: ConversationCreate = ConversationCreate(),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ConversationSummary:
    conv = Conversation(title=payload.title, user_id=current_user.id)
    db.add(conv)
    db.commit()
    db.refresh(conv)
    return _summary(conv, db)


# ---------------------------------------------------------------------------
# List conversations
# ---------------------------------------------------------------------------

@router.get(
    "/",
    response_model=List[ConversationSummary],
    summary="List all conversations, newest first",
)
def list_conversations(
    skip: int = 0,
    limit: int = 200,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[ConversationSummary]:
    convs = (
        db.query(Conversation)
        .filter(Conversation.user_id == current_user.id)
        .order_by(Conversation.updated_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )
    return [_summary(c, db) for c in convs]


# ---------------------------------------------------------------------------
# Get messages
# ---------------------------------------------------------------------------

@router.get(
    "/{conversation_id}/messages",
    response_model=List[MessageOut],
    summary="Fetch all messages for a conversation",
)
def get_messages(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[MessageOut]:
    _get_or_404(conversation_id, db, current_user.id)
    messages = (
        db.query(Message)
        .filter(Message.conversation_id == conversation_id)
        .order_by(Message.created_at)
        .all()
    )
    return [MessageOut.model_validate(m) for m in messages]


# ---------------------------------------------------------------------------
# Rename conversation
# ---------------------------------------------------------------------------

@router.patch(
    "/{conversation_id}",
    response_model=ConversationSummary,
    summary="Rename a conversation",
)
def rename_conversation(
    conversation_id: int,
    payload: ConversationRename,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ConversationSummary:
    conv = _get_or_404(conversation_id, db, current_user.id)
    conv.title = payload.title.strip() or "New Chat"
    conv.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(conv)
    return _summary(conv, db)


# ---------------------------------------------------------------------------
# Delete conversation
# ---------------------------------------------------------------------------

@router.delete(
    "/{conversation_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a conversation and all its messages",
)
def delete_conversation(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    conv = _get_or_404(conversation_id, db, current_user.id)
    db.delete(conv)
    db.commit()


# ---------------------------------------------------------------------------
# Translate inside a conversation
# ---------------------------------------------------------------------------

@router.post(
    "/{conversation_id}/translate",
    response_model=ConversationTranslateResponse,
    summary="Translate text and persist both message turns",
)
def translate_in_conversation(
    conversation_id: int,
    payload: ConversateTranslateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ConversationTranslateResponse:
    conv = _get_or_404(conversation_id, db, current_user.id)

    if not payload.text.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Input text must not be empty.",
        )

    try:
        translated = translator_service.translate(payload.text, payload.direction)
    except (RuntimeError, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        )

    # Count existing messages before this turn
    existing_count = (
        db.query(Message)
        .filter(Message.conversation_id == conversation_id)
        .count()
    )

    user_msg = Message(
        conversation_id=conversation_id,
        role="user",
        text=payload.text,
        direction=payload.direction,
    )
    asst_msg = Message(
        conversation_id=conversation_id,
        role="assistant",
        text=translated,
        direction=payload.direction,
    )
    db.add(user_msg)
    db.add(asst_msg)

    # Auto-title on first message
    title_updated = False
    if existing_count == 0:
        raw = payload.text.strip()
        conv.title = raw[:60] + ("…" if len(raw) > 60 else "")
        title_updated = True

    conv.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(user_msg)
    db.refresh(asst_msg)
    db.refresh(conv)

    return ConversationTranslateResponse(
        user_message=MessageOut.model_validate(user_msg),
        assistant_message=MessageOut.model_validate(asst_msg),
        title=conv.title,
        title_updated=title_updated,
    )


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _get_or_404(conversation_id: int, db: Session, user_id: int) -> Conversation:
    conv = db.query(Conversation).filter(
        Conversation.id == conversation_id,
        Conversation.user_id == user_id
    ).first()
    if not conv:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Conversation {conversation_id} not found.",
        )
    return conv


def _summary(conv: Conversation, db: Session) -> ConversationSummary:
    count = (
        db.query(Message)
        .filter(Message.conversation_id == conv.id)
        .count()
    )
    last = (
        db.query(Message)
        .filter(Message.conversation_id == conv.id, Message.role == "assistant")
        .order_by(Message.created_at.desc())
        .first()
    )
    return ConversationSummary(
        id=conv.id,
        title=conv.title,
        created_at=conv.created_at,
        updated_at=conv.updated_at,
        message_count=count,
        preview=last.text[:80] if last else None,
    )