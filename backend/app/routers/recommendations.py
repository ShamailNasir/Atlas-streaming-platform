from fastapi import APIRouter, HTTPException, Depends
from typing import List, Optional
from pydantic import BaseModel
from app.services.ml_service import RecommenderService

router = APIRouter(prefix="/recommend", tags=["recommendations"])

# --- Pydantic Models ---
class MovieResult(BaseModel):
    id: int
    title: str
    year: str
    genres: List[str]
    poster_url: Optional[str] = None
    match_score: float

class RecommendationResponse(BaseModel):
    query_movie: str
    recommendation_source: str
    weights: Optional[dict] = None
    results: List[MovieResult]

# New Request Body for Dynamic Recommendations
class RecommendationQuery(BaseModel):
    title: str
    tmdb_id: Optional[int] = None
    limit: int = 20
    alpha: float = 0.3
    beta: float = 0.7
    movie_details: Optional[dict] = None  # {Overview, Genres, etc.}

# --- Dependency ---
def get_recommender():
    return RecommenderService()

# --- Endpoints ---

@router.post("/hybrid", response_model=RecommendationResponse)
async def get_hybrid_recommendations(
    query: RecommendationQuery,
    service: RecommenderService = Depends(get_recommender)
):
    """
    Get hybrid recommendations (SRS 4.4 Weighted Logic).
    Supports Dynamic Inference for new movies if 'movie_details' is provided.
    """
    try:
        # Pass movie_details to the service layer (requires update in service layer too)
        # Note: We need to update get_hybrid_recommendations in ml_service first?
        # Let's assume we will pass it to a modified method or handle logic here.
        # Actually, let's look at ml_service.get_hybrid_recommendations.
        # It likely calls get_content and get_collab.
        
        # We need to modify ml_service.get_hybrid_recommendations to accept movie_details.
        # For now, let's look at how we pass it.
        
        data = service.get_hybrid_recommendations(
            title=query.title,
            tmdb_id=query.tmdb_id,
            limit=query.limit, 
            alpha=query.alpha, 
            beta=query.beta,
            movie_details=query.movie_details
        )
        
        if not data.get("results"):
             # If dynamic failed, 404
             raise HTTPException(status_code=404, detail=f"Movie '{query.title}' not found or no recommendations available.")
        return data
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        print(f"Error processing request: {e}")
        raise HTTPException(status_code=500, detail="Internal Server Error")

@router.get("/content/{title}", response_model=RecommendationResponse)
async def get_content_recommendations(title: str, service: RecommenderService = Depends(get_recommender)):
    """
    Debug endpoint: Force Content-Based Filtering.
    """
    results = service.get_content_recommendations(title)
    if not results:
        raise HTTPException(status_code=404, detail=f"Movie '{title}' not found.")
        
    return {
        "query_movie": title,
        "recommendation_source": "content_only",
        "results": results
    }

@router.get("/collab/{title}", response_model=RecommendationResponse)
async def get_collaborative_recommendations(title: str, service: RecommenderService = Depends(get_recommender)):
    """
    Debug endpoint: Force Collaborative Filtering.
    """
    results = service.get_collaborative_recommendations(title)
    # Collab might return empty if not enough data, even if movie exists. 
    # But technically if it returns empty, it's a "Not Found" for recommendations.
    if not results:
        raise HTTPException(status_code=404, detail=f"Movie '{title}' not found or insufficient data for collaborative filtering.")
        
    return {
        "query_movie": title,
        "recommendation_source": "collaborative_only",
        "results": results
    }
