import asyncio
import os
import sys

sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.services.tmdb import TMDBService

async def test():
    tmdb = TMDBService()
    try:
        res = await tmdb.get_tv_details(278573)
        print("RESULT TV NAME:", res.get("name"))
    except Exception as e:
        print("ERROR:", e)

asyncio.run(test())
