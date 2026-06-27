import os
from sqlalchemy.orm import Session
from database import SessionLocal, engine
import models
from models import Dataset, DatasetStatus

def sync_existing_files():
    models.Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    
    datasets_dir = "datasets"
    if not os.path.exists(datasets_dir):
        return

    for filename in os.listdir(datasets_dir):
        if filename.endswith((".csv", ".tsv")):
            # Check if already in DB
            exists = db.query(Dataset).filter(Dataset.filename == filename).first()
            if not exists:
                file_ext = filename.split(".")[-1].lower()
                new_dataset = Dataset(
                    filename=filename,
                    original_name=filename,
                    file_type=file_ext,
                    status=DatasetStatus.PENDING
                )
                db.add(new_dataset)
                print(f"Synced {filename}")
    
    db.commit()
    db.close()

if __name__ == "__main__":
    sync_existing_files()
