"""
ATLAS — Authentication Router
Handles user registration, login, profile management, and library sync.
Uses JWT tokens for stateless authentication and bcrypt for password hashing.
"""
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, EmailStr
from typing import List, Optional
import uuid
import json
import bcrypt
import jwt
import datetime
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from app.database import get_db

router = APIRouter(prefix="/auth", tags=["authentication"])

# ── Configuration ──
import os
import secrets
from dotenv import load_dotenv

load_dotenv()
JWT_SECRET = os.getenv("JWT_SECRET")
if not JWT_SECRET:
    if os.getenv("DATABASE_URL") or os.getenv("ATLAS_PRODUCTION"):
        raise RuntimeError("Set JWT_SECRET before starting production authentication")
    JWT_SECRET = secrets.token_urlsafe(48)
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 72  # Token valid for 3 days

security = HTTPBearer(auto_error=False)

# ── Request/Response Models ──

class RegisterRequest(BaseModel):
    username: str
    email: str
    password: str

class LoginRequest(BaseModel):
    email: str
    password: str

class UpdateProfileRequest(BaseModel):
    username: Optional[str] = None
    avatar_url: Optional[str] = None
    preferences: Optional[dict] = None

class LibrarySyncRequest(BaseModel):
    liked_movie_ids: List[dict] = []

# ── JWT Helpers ──

def create_token(user_id: str, email: str) -> str:
    """Generate a JWT token for an authenticated user."""
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.datetime.utcnow() + datetime.timedelta(hours=JWT_EXPIRATION_HOURS),
        "iat": datetime.datetime.utcnow()
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def decode_token(token: str) -> dict:
    """Decode and verify a JWT token."""
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Dependency that extracts the current user from the JWT token."""
    if credentials is None:
        raise HTTPException(status_code=401, detail="Not authenticated")
    payload = decode_token(credentials.credentials)
    user_id = payload.get("sub")
    
    db = await get_db()
    try:
        cursor = await db.execute("SELECT * FROM users WHERE id = ?", (user_id,))
        user = await cursor.fetchone()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        return dict(user)
    finally:
        await db.close()

# ── Routes ──

@router.post("/register")
async def register(request: RegisterRequest):
    """Create a new user account."""
    # Validate input
    if len(request.username) < 2:
        raise HTTPException(status_code=400, detail="Username must be at least 2 characters")
    if len(request.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
    if "@" not in request.email:
        raise HTTPException(status_code=400, detail="Invalid email format")
    
    db = await get_db()
    try:
        # Check if email already exists
        cursor = await db.execute("SELECT id FROM users WHERE email = ?", (request.email.strip().lower(),))
        existing = await cursor.fetchone()
        if existing:
            raise HTTPException(status_code=409, detail="Email already registered")
        
        # Hash password
        password_hash = bcrypt.hashpw(request.password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
        
        # Create user
        user_id = str(uuid.uuid4())
        await db.execute(
            "INSERT INTO users (id, username, email, password_hash) VALUES (?, ?, ?, ?)",
            (user_id, request.username, request.email.strip().lower(), password_hash)
        )
        await db.commit()
        
        # Generate token
        token = create_token(user_id, request.email.strip().lower())
        
        return {
            "token": token,
            "user": {
                "id": user_id,
                "username": request.username,
                "email": request.email.strip().lower(),
                "avatar_url": "",
                "preferences": {}
            }
        }
    finally:
        await db.close()

@router.post("/login")
async def login(request: LoginRequest):
    """Authenticate a user and return a JWT token."""
    db = await get_db()
    try:
        cursor = await db.execute("SELECT * FROM users WHERE email = ?", (request.email.strip().lower(),))
        user = await cursor.fetchone()
        
        if not user:
            raise HTTPException(status_code=401, detail="Invalid email or password")
        
        user = dict(user)
        
        # Verify password
        if not bcrypt.checkpw(request.password.encode('utf-8'), user['password_hash'].encode('utf-8')):
            raise HTTPException(status_code=401, detail="Invalid email or password")
        
        # Generate token
        token = create_token(user['id'], user['email'])
        
        # Parse stored preferences
        try:
            preferences = json.loads(user.get('preferences', '{}'))
        except:
            preferences = {}
        
        return {
            "token": token,
            "user": {
                "id": user['id'],
                "username": user['username'],
                "email": user['email'],
                "avatar_url": user.get('avatar_url', ''),
                "preferences": preferences
            }
        }
    finally:
        await db.close()

@router.get("/me")
async def get_profile(current_user: dict = Depends(get_current_user)):
    """Get the current user's profile."""
    try:
        preferences = json.loads(current_user.get('preferences', '{}'))
    except:
        preferences = {}
    
    return {
        "id": current_user['id'],
        "username": current_user['username'],
        "email": current_user['email'],
        "avatar_url": current_user.get('avatar_url', ''),
        "preferences": preferences,
        "created_at": current_user.get('created_at', '')
    }

@router.put("/me")
async def update_profile(request: UpdateProfileRequest, current_user: dict = Depends(get_current_user)):
    """Update the current user's profile."""
    db = await get_db()
    try:
        updates = []
        params = []
        
        if request.username is not None:
            updates.append("username = ?")
            params.append(request.username)
        if request.avatar_url is not None:
            updates.append("avatar_url = ?")
            params.append(request.avatar_url)
        if request.preferences is not None:
            updates.append("preferences = ?")
            params.append(json.dumps(request.preferences))
        
        if updates:
            params.append(current_user['id'])
            await db.execute(f"UPDATE users SET {', '.join(updates)} WHERE id = ?", params)
            await db.commit()
        
        return {"message": "Profile updated successfully"}
    finally:
        await db.close()

@router.put("/library")
async def sync_library(request: LibrarySyncRequest, current_user: dict = Depends(get_current_user)):
    """Sync the user's liked movies library to the server."""
    db = await get_db()
    try:
        await db.execute(
            "UPDATE users SET liked_movie_ids = ? WHERE id = ?",
            (json.dumps(request.liked_movie_ids), current_user['id'])
        )
        await db.commit()
        return {"message": "Library synced", "count": len(request.liked_movie_ids)}
    finally:
        await db.close()

@router.get("/library")
async def get_library(current_user: dict = Depends(get_current_user)):
    """Fetch the user's liked movies library from the server."""
    try:
        library = json.loads(current_user.get('liked_movie_ids', '[]'))
    except:
        library = []
    return {"liked_movie_ids": library}
