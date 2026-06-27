import sys
from database import SessionLocal
from models import User, UserRole

def create_admin(username, password):
    db = SessionLocal()
    existing = db.query(User).filter(User.username == username).first()
    if existing:
        print(f"User {username} already exists.")
        return
    
    admin = User(username=username, password=password, role=UserRole.ADMIN)
    db.add(admin)
    db.commit()
    print(f"Admin user {username} created successfully.")
    db.close()

if __name__ == "__main__":
    if len(sys.argv) != 3:
        print("Usage: python create_admin.py <username> <password>")
    else:
        create_admin(sys.argv[1], sys.argv[2])
