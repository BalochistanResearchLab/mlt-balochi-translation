from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional

class DatasetEntryBase(BaseModel):
    original_english: str = Field(..., min_length=1)
    original_balochi_latini: str = Field(..., min_length=1)

class DatasetEntryCreate(DatasetEntryBase):
    pass

class DatasetEntryUpdate(BaseModel):
    corrected_english: Optional[str] = None
    corrected_balochi_latini: Optional[str] = None
    is_validated: Optional[bool] = None

class DatasetEntryResponse(DatasetEntryBase):
    id: int
    corrected_english: Optional[str] = None
    corrected_balochi_latini: Optional[str] = None
    is_validated: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}

class PaginatedDatasetResponse(BaseModel):
    total: int
    page: int
    size: int
    items: list[DatasetEntryResponse]