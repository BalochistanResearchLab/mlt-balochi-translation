from pydantic import BaseModel, Field

class UserCreate(BaseModel):
    username: str
    email: str
    password: str = Field(..., max_length=72) # Add max_length constraint

class UserLogin(BaseModel):
    username: str
    password: str = Field(..., max_length=72) # Add max_length constraint

class UserInDB(BaseModel):
    id: int
    username: str
    email: str
    is_admin: bool

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: str | None = None