from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.feedback_schemas import FeedbackCreate, FeedbackResponse, FeedbackUpdate
from app.models.models import Feedback, User, Translation
from app.core.security import get_current_user, get_current_active_admin_user

router = APIRouter()

@router.post("/", response_model=FeedbackResponse, status_code=status.HTTP_201_CREATED)
def submit_feedback(
    feedback_request: FeedbackCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    translation = db.query(Translation).filter(Translation.id == feedback_request.translation_id).first()
    if not translation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Translation not found")

    db_feedback = Feedback(
        user_id=current_user.id,
        translation_id=feedback_request.translation_id,
        original_text=feedback_request.original_text,
        corrected_text=feedback_request.corrected_text
    )
    db.add(db_feedback)
    db.commit()
    db.refresh(db_feedback)
    return db_feedback

@router.get("/", response_model=List[FeedbackResponse])
def get_all_feedback(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_admin_user) # Admin-only access
):
    return db.query(Feedback).all()

@router.patch("/{feedback_id}", response_model=FeedbackResponse)
def toggle_feedback_approval(
    feedback_id: int,
    feedback_update: FeedbackUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_admin_user) # Admin-only access
):
    db_feedback = db.query(Feedback).filter(Feedback.id == feedback_id).first()
    if not db_feedback:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Feedback not found")

    db_feedback.is_approved = feedback_update.is_approved
    db.commit()
    db.refresh(db_feedback)
    return db_feedback