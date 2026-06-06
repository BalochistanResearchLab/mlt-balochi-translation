"""
SQLAlchemy ORM models.

Database connection string:
  Set DATABASE_URL in Replit Secrets, e.g.:
    postgresql://user:password@host:5432/dbname
  If not set, the app falls back to a local SQLite file for development.
"""

from datetime import datetime

from sqlalchemy import Column, DateTime, Integer, String, Text
from sqlalchemy.ext.declarative import declarative_base

Base = declarative_base()


class Feedback(Base):
    """
    Stores user-submitted translation corrections — the 'golden dataset'
    used to retrain and evaluate the model over time.
    """

    __tablename__ = "feedback"

    id = Column(Integer, primary_key=True, index=True)

    # The original text the user submitted for translation
    input_text = Column(Text, nullable=False)

    # The AI-generated translation that was shown to the user
    output_text = Column(Text, nullable=False)

    # The correct translation as provided by the user
    user_correction = Column(Text, nullable=False)

    # Categorises the type of error for filtered dataset queries
    issue_category = Column(String(64), nullable=False, default="other")

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
