from sqlalchemy import Column, Integer, String, DateTime, Enum, ForeignKey, Boolean, Text, JSON
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from database import Base
import enum

class UserRole(enum.Enum):
    ADMIN = "admin"
    VALIDATOR = "validator"

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    password = Column(String)
    role = Column(Enum(UserRole), default=UserRole.VALIDATOR)

class DatasetStatus(enum.Enum):
    PENDING = "pending"
    VALIDATED = "validated"

class Dataset(Base):
    __tablename__ = "datasets"
    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String, unique=True, index=True)
    original_name = Column(String)
    file_type = Column(String)
    columns = Column(JSON) # Store column names as a list
    status = Column(Enum(DatasetStatus), default=DatasetStatus.PENDING)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    rows = relationship("DatasetRow", back_populates="dataset", cascade="all, delete-orphan")

class DatasetRow(Base):
    __tablename__ = "dataset_rows"
    id = Column(Integer, primary_key=True, index=True)
    dataset_id = Column(Integer, ForeignKey("datasets.id"))
    data = Column(JSON) # Store the row content as a dictionary
    is_validated = Column(Boolean, default=False)
    is_approved = Column(Boolean, default=False)
    
    dataset = relationship("Dataset", back_populates="rows")
    validation_entry = relationship("ValidationEntry", back_populates="dataset_row", uselist=False)

class ValidationEntry(Base):
    __tablename__ = "validation_entries"
    id = Column(Integer, primary_key=True, index=True)
    dataset_id = Column(Integer, ForeignKey("datasets.id"))
    dataset_row_id = Column(Integer, ForeignKey("dataset_rows.id"))
    corrected_data = Column(JSON)
    validator_id = Column(Integer, ForeignKey("users.id"))
    is_admin_approved = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    validator = relationship("User")
    dataset = relationship("Dataset")
    dataset_row = relationship("DatasetRow", back_populates="validation_entry")
