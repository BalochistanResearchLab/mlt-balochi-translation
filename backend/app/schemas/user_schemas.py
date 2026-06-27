from pydantic import BaseModel, Field, EmailStr
from datetime import datetime
from typing import Optional

class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=72)
    # role can be set during creation, but usually defaults to 'user' in the backend logic
    role: Optional[str] = "user"
    
    model_config = {"from_attributes": True}


class UserLogin(BaseModel):
    username: str = Field(..., min_length=1, max_length=50)
    password: str = Field(..., min_length=1, max_length=72)
    
    model_config = {"from_attributes": True}


class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    is_active: bool = True
    role: str = "user" # Changed from is_admin
    created_at: Optional[datetime] = None
    
    model_config = {"from_attributes": True}


class UserInDB(BaseModel):
    id: int
    username: str
    email: str
    hashed_password: str
    is_active: bool = True
    role: str = "user" # Changed from is_admin
    
    model_config = {"from_attributes": True}


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    
    model_config = {"from_attributes": True}


class TokenData(BaseModel):
    username: Optional[str] = None
    
    model_config = {"from_attributes": True}