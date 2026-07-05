from fastapi import APIRouter, Depends, HTTPException, status, Response, UploadFile, File
from sqlalchemy.orm import Session
from typing import List, Optional
import io
import csv

from app.core.database import get_db
from app.models.models import DatasetEntry, User
from app.schemas.dataset_schemas import DatasetEntryCreate, DatasetEntryResponse, DatasetEntryUpdate, PaginatedDatasetResponse
from app.api.endpoints.auth import get_current_active_validator, get_current_active_admin # Import both validator and admin dependencies

router = APIRouter(prefix="/datasets", tags=["datasets"])

@router.post("/", response_model=DatasetEntryResponse, status_code=status.HTTP_201_CREATED)
def create_dataset_entry(
    entry: DatasetEntryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_validator) # Protected by validator role
):
    db_entry = DatasetEntry(
        original_english=entry.original_english,
        original_balochi_latini=entry.original_balochi_latini,
        # Initially, corrected fields can be same as original or empty
        corrected_english=None,
        corrected_balochi_latini=None,
        is_validated=False
    )
    db.add(db_entry)
    db.commit()
    db.refresh(db_entry)
    return db_entry

@router.post("/upload", status_code=status.HTTP_201_CREATED)
def upload_dataset_tsv(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_admin) # Protected by ADMIN role
):
    if not file.filename.endswith(".tsv"):
        raise HTTPException(status_code=400, detail="Only .tsv files are accepted")

    content = file.file.read().decode("utf-8")
    csv_file = io.StringIO(content)
    reader = csv.reader(csv_file, delimiter='\t')

    header = next(reader, None) # Read header row
    if header is None:
        raise HTTPException(status_code=400, detail="Empty TSV file")

    # Flexible column mapping
    header_map = {
        "english": "original_english",
        "original_english": "original_english",
        "balochi": "original_balochi_latini",
        "original_balochi_latini": "original_balochi_latini",
    }
    
    # Identify actual column names and their indices
    col_indices = {}
    for i, col_name in enumerate(header):
        normalized_col_name = col_name.strip().lower()
        if normalized_col_name in header_map:
            col_indices[header_map[normalized_col_name]] = i

    if "original_english" not in col_indices or "original_balochi_latini" not in col_indices:
        raise HTTPException(
            status_code=400,
            detail="TSV header must contain 'english' or 'original_english' AND 'balochi' or 'original_balochi_latini'."
        )

    new_entries = []
    for i, row in enumerate(reader):
        if not row: # Skip empty rows
            continue
        try:
            # Use the mapped indices
            original_english = row[col_indices["original_english"]].strip()
            original_balochi_latini = row[col_indices["original_balochi_latini"]].strip()

            if not original_english or not original_balochi_latini:
                raise ValueError("Both original_english and original_balochi_latini must not be empty.")

            db_entry = DatasetEntry(
                original_english=original_english,
                original_balochi_latini=original_balochi_latini,
                corrected_english=None,
                corrected_balochi_latini=None,
                is_validated=False
            )
            db.add(db_entry)
            new_entries.append(db_entry)
        except IndexError:
            raise HTTPException(status_code=400, detail=f"Row {i+2} has an incorrect number of columns or missing data.")
        except ValueError as e:
            raise HTTPException(status_code=400, detail=f"Error in row {i+2}: {e}")
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Unexpected error processing row {i+2}: {e}")

    db.commit()
    for entry in new_entries:
        db.refresh(entry) # Refresh to get generated IDs and timestamps

    return {"message": f"Successfully uploaded {len(new_entries)} dataset entries."}


@router.get("/", response_model=PaginatedDatasetResponse)
def read_dataset_entries(
    skip: int = 0,
    limit: int = 100,
    is_validated: Optional[bool] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_validator) # Protected by validator role
):
    query = db.query(DatasetEntry)
    if is_validated is not None:
        query = query.filter(DatasetEntry.is_validated == is_validated)
    
    total = query.count()
    entries = query.offset(skip).limit(limit).all()
    
    return PaginatedDatasetResponse(
        total=total,
        page=skip // limit + 1,
        size=len(entries),
        items=entries
    )

@router.get("/{entry_id}", response_model=DatasetEntryResponse)
def read_dataset_entry(
    entry_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_validator) # Protected by validator role
):
    db_entry = db.query(DatasetEntry).filter(DatasetEntry.id == entry_id).first()
    if db_entry is None:
        raise HTTPException(status_code=404, detail="Dataset entry not found")
    return db_entry

@router.put("/{entry_id}", response_model=DatasetEntryResponse)
def update_dataset_entry(
    entry_id: int,
    entry: DatasetEntryUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_validator) # Protected by validator role
):
    db_entry = db.query(DatasetEntry).filter(DatasetEntry.id == entry_id).first()
    if db_entry is None:
        raise HTTPException(status_code=404, detail="Dataset entry not found")
    
    update_data = entry.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_entry, key, value)
    
    db.add(db_entry)
    db.commit()
    db.refresh(db_entry)
    return db_entry

@router.delete("/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_dataset_entry(
    entry_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_validator) # Protected by validator role
):
    db_entry = db.query(DatasetEntry).filter(DatasetEntry.id == entry_id).first()
    if db_entry is None:
        raise HTTPException(status_code=404, detail="Dataset entry not found")
    
    db.delete(db_entry)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)

@router.get("/export/tsv", response_class=Response)
def export_dataset_to_tsv(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_admin) # Protected by ADMIN role
):
    # Fetch only validated entries
    entries = db.query(DatasetEntry).filter(DatasetEntry.is_validated == True).all()
    
    output = io.StringIO()
    writer = csv.writer(output, delimiter='\t')
    
    # Write header
    writer.writerow([
        "id",
        "original_english",
        "original_balochi_latini",
        "corrected_english",
        "corrected_balochi_latini",
        "is_validated",
        "created_at",
        "updated_at"
    ])
    
    # Write data rows
    for entry in entries:
        writer.writerow([
            entry.id,
            entry.original_english,
            entry.original_balochi_latini,
            entry.corrected_english if entry.corrected_english is not None else "",
            entry.corrected_balochi_latini if entry.corrected_balochi_latini is not None else "",
            entry.is_validated,
            entry.created_at.isoformat(),
            entry.updated_at.isoformat()
        ])
    
    output.seek(0)
    
    headers = {
        "Content-Disposition": "attachment; filename=validated_dataset.tsv",
        "Content-Type": "text/tab-separated-values",
    }
    return Response(content=output.getvalue(), headers=headers)