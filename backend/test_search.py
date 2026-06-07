import asyncio
import os
import sys

sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.services.tmdb import TMDBService

async def test():
    tmdb = TMDBService()
    try:
        res = await tmdb.search_movies('The Perfect Crown')
        for r in res:
            print(r['id'], r.get('title'))
    except Exception as e:
        print("ERROR:", e)

asyncio.run(test())
