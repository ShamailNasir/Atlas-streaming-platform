import os
import httpx
from typing import List, Dict, Any
from dotenv import load_dotenv

# Load API Key from .env
load_dotenv()
TMDB_API_KEY = os.getenv("TMDB_API_KEY")
BASE_URL = "https://api.themoviedb.org/3"

class TMDBService:
    """
    Service to fetch 'Live' data from TMDB API.
    Used for: Trending, New Releases, and Search Fallback.
    """
    
    async def _get(self, endpoint: str, params: Dict = None) -> Dict:
        if not TMDB_API_KEY:
            print("WARNING: No TMDB_API_KEY found in .env")
            return {}
            
        default_params = {"api_key": TMDB_API_KEY, "language": "en-US"}
        if params:
            default_params.update(params)
            
        async with httpx.AsyncClient() as client:
            try:
                response = await client.get(f"{BASE_URL}{endpoint}", params=default_params)
                response.raise_for_status()
                return response.json()
            except Exception as e:
                print(f"TMDB API Error ({endpoint}): {e}")
                return {}

    async def get_trending_movies(self, time_window: str = "week") -> List[Dict]:
        """Fetch trending movies (day/week)."""
        data = await self._get(f"/trending/movie/{time_window}")
        return data.get("results", [])

    async def get_now_playing(self) -> List[Dict]:
        """Fetch movies currently in theaters (New Releases)."""
        data = await self._get("/movie/now_playing")
        return data.get("results", [])

    async def get_trending_tv(self, time_window: str = "week") -> List[Dict]:
        """Fetch trending TV shows (day/week)."""
        data = await self._get(f"/trending/tv/{time_window}")
        return data.get("results", [])

    async def get_on_the_air(self) -> List[Dict]:
        """Fetch TV shows currently airing new episodes."""
        data = await self._get("/tv/on_the_air")
        return data.get("results", [])

    async def get_popular_tv(self) -> List[Dict]:
        """Fetch popular TV shows."""
        data = await self._get("/tv/popular")
        return data.get("results", [])
        
    async def search_movies(self, query: str) -> List[Dict]:
        """Search TMDB for movies (Fallback)."""
        data = await self._get("/search/movie", {"query": query})
        return data.get("results", [])

    async def get_movie_details(self, tmdb_id: int) -> Dict:
        """Get full details (Cast, Crew, High-Res Images)."""
        return await self._get(f"/movie/{tmdb_id}", {"append_to_response": "credits,videos,recommendations,external_ids"})

    async def get_tv_details(self, tmdb_id: int) -> Dict:
        """Get full details for TV Shows."""
        return await self._get(f"/tv/{tmdb_id}", {"append_to_response": "credits,videos,recommendations,external_ids"})

    async def search_tv(self, query: str) -> List[Dict]:
        """Search TMDB for TV Shows."""
        data = await self._get("/search/tv", {"query": query})
        return data.get("results", [])

    async def get_tv_season(self, tmdb_id: int, season_number: int) -> Dict:
        """Get all episodes for a specific season of a TV show."""
        return await self._get(f"/tv/{tmdb_id}/season/{season_number}")

    async def get_tv_episode(self, tmdb_id: int, season_number: int, episode_number: int) -> Dict:
        """Get details for a specific episode."""
        return await self._get(f"/tv/{tmdb_id}/season/{season_number}/episode/{episode_number}")

    async def discover_movies(self, sort_by: str = "popularity.desc", page: int = 1,
                               with_genres: str = None, vote_avg_gte: float = None,
                               vote_avg_lte: float = None, year: int = None,
                               vote_count_gte: int = None,
                               with_original_language: str = None,
                               release_date_gte: str = None) -> Dict:
        """Discover movies with sorting and filtering."""
        import asyncio
        # Fetch two TMDB pages to get 40 results instead of 20
        params1 = {"sort_by": sort_by, "page": page * 2 - 1, "include_adult": "false"}
        params2 = {"sort_by": sort_by, "page": page * 2, "include_adult": "false"}
        
        for p in [params1, params2]:
            if with_genres: p["with_genres"] = with_genres
            if vote_avg_gte is not None: p["vote_average.gte"] = vote_avg_gte
            if vote_avg_lte is not None: p["vote_average.lte"] = vote_avg_lte
            if year: p["primary_release_year"] = year
            if vote_count_gte is not None: p["vote_count.gte"] = vote_count_gte
            if with_original_language: p["with_original_language"] = with_original_language
            if release_date_gte: p["primary_release_date.gte"] = release_date_gte
            
        res1, res2 = await asyncio.gather(
            self._get("/discover/movie", params1),
            self._get("/discover/movie", params2)
        )
        
        combined_results = res1.get("results", []) + res2.get("results", [])
        return {
            "page": page,
            "results": combined_results,
            "total_pages": res1.get("total_pages", 1) // 2,
            "total_results": res1.get("total_results", 0)
        }

    async def discover_tv(self, sort_by: str = "popularity.desc", page: int = 1,
                           with_genres: str = None, vote_avg_gte: float = None,
                           vote_avg_lte: float = None, year: int = None,
                           vote_count_gte: int = None,
                           with_original_language: str = None,
                           with_keywords: str = None) -> Dict:
        """Discover TV shows with sorting and filtering."""
        # Fix sort_by for TV: TMDB uses first_air_date instead of primary_release_date
        tv_sort = sort_by.replace("primary_release_date", "first_air_date")
        # Revenue doesn't apply to TV, map to popularity instead
        if "revenue" in tv_sort:
            tv_sort = "popularity.desc"
        import asyncio
        params1 = {"sort_by": tv_sort, "page": page * 2 - 1, "include_adult": "false"}
        params2 = {"sort_by": tv_sort, "page": page * 2, "include_adult": "false"}
        
        for p in [params1, params2]:
            if with_genres: p["with_genres"] = with_genres
            if vote_avg_gte is not None: p["vote_average.gte"] = vote_avg_gte
            if vote_avg_lte is not None: p["vote_average.lte"] = vote_avg_lte
            if year: p["first_air_date_year"] = year
            if vote_count_gte is not None: p["vote_count.gte"] = vote_count_gte
            if with_original_language: p["with_original_language"] = with_original_language
            if with_keywords: p["with_keywords"] = with_keywords
            
        res1, res2 = await asyncio.gather(
            self._get("/discover/tv", params1),
            self._get("/discover/tv", params2)
        )
        
        combined_results = res1.get("results", []) + res2.get("results", [])
        return {
            "page": page,
            "results": combined_results,
            "total_pages": res1.get("total_pages", 1) // 2,
            "total_results": res1.get("total_results", 0)
        }

    async def get_movie_genres(self) -> List[Dict]:
        """Get list of movie genres."""
        data = await self._get("/genre/movie/list")
        return data.get("genres", [])

    async def get_tv_genres(self) -> List[Dict]:
        """Get list of TV genres."""
        data = await self._get("/genre/tv/list")
        return data.get("genres", [])

    async def get_tv_recommendations(self, tv_id: int) -> List[Dict]:
        """Get recommendations for a specific TV show."""
        data = await self._get(f"/tv/{tv_id}/recommendations")
        return data.get("results", [])

