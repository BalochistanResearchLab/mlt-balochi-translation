import os
import shutil
import pandas as pd
import json
import io
from typing import List, Optional, Dict, Any
from fastapi import FastAPI, UploadFile, File, HTTPException, Depends, Query, Body, Form
from sqlalchemy.orm import Session
from fastapi.responses import FileResponse, HTMLResponse, StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

import models
from database import SessionLocal, engine, get_db
from models import Dataset, DatasetStatus, User, UserRole, ValidationEntry, DatasetRow

models.Base.metadata.create_all(bind=engine)

admin_username = os.getenv("ADMIN_USERNAME")
admin_password = os.getenv("ADMIN_PASSWORD")

if admin_username and admin_password:
    with SessionLocal() as db:
        if not db.query(User).filter(User.role == UserRole.ADMIN).first():
            admin_user = User(
                username=admin_username,
                password=admin_password,
                role=UserRole.ADMIN
            )
            db.add(admin_user)
            db.commit()
            print("Initial admin user created from environment variables.")
elif os.getenv("APP_ENV") == "production":
    print("WARNING: ADMIN_USERNAME and ADMIN_PASSWORD are required to auto-create an admin user.")


app = FastAPI(title="balDataStudio")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class UserAuth(BaseModel):
    username: str
    password: str

class RowVerify(BaseModel):
    dataset_id: int
    row_id: int
    data: Dict[str, Any]
    user_id: int

# --- Auth ---
@app.post("/signup")
def signup(user: UserAuth, db: Session = Depends(get_db)):
    if db.query(User).filter(User.username == user.username).first():
        raise HTTPException(status_code=400, detail="Username taken")
    new_user = User(username=user.username, password=user.password, role=UserRole.VALIDATOR)
    db.add(new_user); db.commit()
    return {"id": new_user.id, "username": new_user.username, "role": "validator"}

@app.post("/login")
def login(user: UserAuth, db: Session = Depends(get_db)):
    db_user = db.query(User).filter(User.username == user.username, User.password == user.password).first()
    if not db_user: raise HTTPException(status_code=401, detail="Invalid credentials")
    return {"id": db_user.id, "username": db_user.username, "role": "admin" if db_user.role == UserRole.ADMIN else "validator"}

# --- Admin Operations ---
@app.post("/admin/upload/")
async def admin_upload(file: UploadFile = File(...), db: Session = Depends(get_db)):
    content = await file.read()
    df = pd.read_csv(io.BytesIO(content), sep=None, engine='python').fillna("")
    
    db_ds = Dataset(
        filename=file.filename,
        original_name=file.filename,
        file_type=file.filename.split(".")[-1],
        columns=df.columns.tolist()
    )
    db.add(db_ds); db.commit(); db.refresh(db_ds)
    
    # Store all rows in DB
    rows = [DatasetRow(dataset_id=db_ds.id, data=row) for row in df.to_dict(orient="records")]
    db.bulk_save_objects(rows); db.commit()
    return {"message": f"Uploaded {len(rows)} rows to database"}

@app.get("/admin/stats")
def get_stats(db: Session = Depends(get_db)):
    validators = db.query(User).filter(User.role == UserRole.VALIDATOR).all()
    return [{
        "username": u.username,
        "total_submitted": db.query(ValidationEntry).filter(ValidationEntry.validator_id == u.id).count(),
        "approved": db.query(ValidationEntry).filter(ValidationEntry.validator_id == u.id, ValidationEntry.is_admin_approved == True).count()
    } for u in validators]

@app.get("/admin/pending")
def get_pending(db: Session = Depends(get_db)):
    entries = db.query(ValidationEntry).filter(ValidationEntry.is_admin_approved == False).all()
    return [{
        "id": e.id,
        "dataset_name": e.dataset.filename,
        "row_id": e.dataset_row_id,
        "data": e.corrected_data,
        "validator": e.validator.username
    } for e in entries]

@app.post("/admin/approve/{entry_id}")
def approve_entry(entry_id: int, db: Session = Depends(get_db)):
    entry = db.query(ValidationEntry).filter(ValidationEntry.id == entry_id).first()
    if not entry: raise HTTPException(404)
    
    entry.is_admin_approved = True
    entry.dataset_row.is_approved = True
    # Update the actual row data with the corrected version
    entry.dataset_row.data = entry.corrected_data
    db.commit()
    return {"message": "Approved"}

# --- Validator Operations ---
@app.get("/datasets/")
def list_datasets(db: Session = Depends(get_db)):
    datasets = db.query(Dataset).all()
    res = []
    for ds in datasets:
        total = db.query(DatasetRow).filter(DatasetRow.dataset_id == ds.id).count()
        validated = db.query(DatasetRow).filter(DatasetRow.dataset_id == ds.id, DatasetRow.is_validated == True).count()
        res.append({
            "id": ds.id,
            "filename": ds.filename,
            "total_rows": total,
            "remaining": total - validated,
            "progress": round((validated/total*100),1) if total > 0 else 0
        })
    return res

@app.get("/datasets/{dataset_id}/content")
def get_content(dataset_id: int, page: int = 1, db: Session = Depends(get_db)):
    dataset = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    page_size = 100
    query = db.query(DatasetRow).filter(DatasetRow.dataset_id == dataset_id, DatasetRow.is_validated == False)
    total_avail = query.count()
    rows = query.offset((page - 1) * page_size).limit(page_size).all()
    
    return {
        "columns": dataset.columns,
        "data": [r.data for r in rows],
        "row_ids": [r.id for r in rows],
        "total_pages": (total_avail + page_size - 1) // page_size,
        "page": page,
        "total_remaining": total_avail
    }

@app.post("/verify-row")
def verify_row(payload: RowVerify, db: Session = Depends(get_db)):
    row = db.query(DatasetRow).filter(DatasetRow.id == payload.row_id).first()
    if not row: raise HTTPException(404)
    
    row.is_validated = True
    entry = ValidationEntry(
        dataset_id=payload.dataset_id,
        dataset_row_id=payload.row_id,
        corrected_data=payload.data,
        validator_id=payload.user_id
    )
    db.add(entry); db.commit()
    return {"message": "Success"}

@app.get("/admin/download-final")
def download_final(db: Session = Depends(get_db)):
    approved_rows = db.query(DatasetRow).filter(DatasetRow.is_approved == True).all()
    if not approved_rows: raise HTTPException(404, detail="No approved rows")
    
    df = pd.DataFrame([r.data for r in approved_rows])
    output = io.StringIO()
    df.to_csv(output, index=False)
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode()),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=bal_datasets_final.csv"}
    )

@app.get("/", response_class=HTMLResponse)
def serve_frontend():
    with open("index.html", "r") as f: return f.read()
