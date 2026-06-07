import asyncio
import os
import sys

# Add backend directory to sys.path so app module can be found
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.routers.catalog import get_details
from app.services.ml_service import RecommenderService
from app.services.tmdb import TMDBService

async def test():
    ml = RecommenderService()
    ml.load_models()
    tmdb = TMDBService()
    try:
        res = await get_details(278573, ml, tmdb)
        print("RESULT TITLE:", res.get("title"))
    except Exception as e:
        print("ERROR:", e)

asyncio.run(test())
