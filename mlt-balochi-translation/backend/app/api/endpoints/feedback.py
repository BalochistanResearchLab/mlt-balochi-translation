"""
POST /feedback — submit a translation correction.
GET  /feedback — list all submissions (no auth required for now; add
                 IP-rate-limiting or admin auth before going to prod).
DELETE /feedback/{id} — delete a feedback record (admin only).
"""

from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.models import Feedback
from app.schemas.feedback_schemas import (
    FeedbackCreate,
    FeedbackResponse,
)

router = APIRouter(prefix="/feedback", tags=["feedback"])


@router.post(
    "/",
    response_model=FeedbackResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Submit a translation correction",
)
def submit_feedback(
    payload: FeedbackCreate,
    db: Session = Depends(get_db),
) -> FeedbackResponse:
    """
    Accept a user correction and persist it to the feedback table.

    This endpoint requires no authentication so that anonymous visitors
    can contribute to the golden dataset.
    """
    record = Feedback(
        input_text=payload.input_text,
        output_text=payload.output_text,
        user_correction=payload.user_correction,
        issue_category=payload.issue_category,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return FeedbackResponse.model_validate(record)


@router.get(
    "/",
    response_model=List[FeedbackResponse],
    summary="List all feedback submissions",
)
def list_feedback(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
) -> List[FeedbackResponse]:
    """Return paginated feedback records, newest first."""
    records = (
        db.query(Feedback)
        .order_by(Feedback.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )
    return [FeedbackResponse.model_validate(r) for r in records]


@router.delete(
    "/{feedback_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a feedback record",
)
def delete_feedback(
    feedback_id: int,
    db: Session = Depends(get_db),
) -> None:
    """Remove a single feedback entry by ID."""
    record = db.query(Feedback).filter(Feedback.id == feedback_id).first()
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Feedback record {feedback_id} not found.",
        )
    db.delete(record)
    db.commit()