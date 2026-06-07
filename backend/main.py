from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.services.ml_service import RecommenderService
from app.routers import recommendations, catalog, streams, auth
from app.database import init_db

@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Life span context manager for FastAPI.
    Loads the pre-trained ML models into memory on startup.
    """
    # Initialize database
    print("Starting up: Initializing database...")
    await init_db()
    
    print("Starting up: Loading pre-trained ML models...")
    service = RecommenderService()
    try:
        service.load_models()
    except Exception as e:
        print(f"WARNING: Failed to load models on startup: {e}")
        print("The API will start, but recommendations might fail until models are fixed.")
    
    yield
    
    print("Shutting down...")

app = FastAPI(
    title="ATLAS — Personalized Content Recommendation System",
    description="High-performance API for serving movie recommendations using Hybrid Filtering (Content-Based + Collaborative).",
    version="2.0.0",
    lifespan=lifespan
)

# --- CORS Middleware ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins for development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Routers ---
app.include_router(recommendations.router)
app.include_router(catalog.router)
app.include_router(streams.router)
app.include_router(auth.router)

@app.get("/")
async def root():
    return {"message": "Welcome to ATLAS Recommendation API. Visit /docs for Swagger UI."}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
