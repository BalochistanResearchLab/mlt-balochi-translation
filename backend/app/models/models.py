"""
SQLAlchemy ORM models.

Database connection string:
  Set DATABASE_URL in Replit Secrets, e.g.:
    postgresql://user:password@host:5432/dbname
  If not set, the app falls back to a local SQLite file for development.
"""

from datetime import datetime

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import declarative_base, relationship

Base = declarative_base()

class User(Base):
    """
    Represents a registered user who can own conversations.
    """
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    role = Column(String(50), default="user", nullable=False) # e.g., "user", "validator", "admin"
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    conversations = relationship("Conversation", back_populates="user", cascade="all, delete-orphan")
    # Add a back_populates for DatasetEntry to allow User.validated_entries access
    validated_entries = relationship("DatasetEntry", back_populates="validator")


class Feedback(Base):
    """
    Stores user-submitted translation corrections — the 'golden dataset'
    used to retrain and evaluate the model over time.
    """
    __tablename__ = "feedback"

    id = Column(Integer, primary_key=True, index=True)
    input_text = Column(Text, nullable=False)
    output_text = Column(Text, nullable=False)
    user_correction = Column(Text, nullable=False)
    issue_category = Column(String(64), nullable=False, default="other")
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class Conversation(Base):
    """
    A named chat thread. Each conversation contains multiple messages.
    Title is auto-set from the first user message.
    """
    __tablename__ = "conversations"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False, default="New Chat")
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    user = relationship("User", back_populates="conversations")
    messages = relationship(
        "Message",
        back_populates="conversation",
        cascade="all, delete-orphan",
        order_by="Message.created_at",
    )


class Message(Base):
    """
    A single turn inside a Conversation.
    role = 'user'      → the source text the user submitted
    role = 'assistant' → the AI-translated result
    direction = 'bal'  → source was English, output is Balochi
    direction = 'en'   → source was Balochi, output is English
    """
    __tablename__ = "messages"

    id = Column(Integer, primary_key=True, index=True)
    conversation_id = Column(
        Integer,
        ForeignKey("conversations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    role = Column(String(20), nullable=False)
    text = Column(Text, nullable=False)
    direction = Column(String(10), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    conversation = relationship("Conversation", back_populates="messages")


class DatasetEntry(Base):
    """
    Represents a single entry in the dataset for validation.
    """
    __tablename__ = "dataset_entries"

    id = Column(Integer, primary_key=True, index=True)
    original_english = Column(Text, nullable=False)
    original_balochi_latini = Column(Text, nullable=False)
    corrected_english = Column(Text, nullable=True)
    corrected_balochi_latini = Column(Text, nullable=True)
    is_validated = Column(Boolean, default=False, nullable=False)
    validator_id = Column(Integer, ForeignKey("users.id"), nullable=True) # New field to track validator
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    validator = relationship("User", back_populates="validated_entries") # Relationship to User model