from fastapi import APIRouter, Depends, Query
from typing import List, Dict, Optional
from app.services.streaming_service import StreamingService

router = APIRouter(prefix="/streams", tags=["streams"])

def get_streaming_service():
    return StreamingService()

@router.get("/yts/{imdb_id}")
async def get_yts_streams(
    imdb_id: str,
    service: StreamingService = Depends(get_streaming_service)
):
    """Get available YTS streams for a movie by IMDB ID."""
    if not imdb_id:
        return {"streams": []}
    streams = service.get_movie_streams(imdb_id)
    return {"streams": streams}

@router.get("/torrentio/movie/{imdb_id}")
async def get_torrentio_movie(
    imdb_id: str,
    service: StreamingService = Depends(get_streaming_service)
):
    """Get torrent streams from Torrentio for a movie."""
    if not imdb_id:
        return {"streams": []}
    streams = service.get_torrentio_streams(imdb_id, media_type="movie")
    return {"streams": streams}

@router.get("/torrentio/tv/{imdb_id}/{season}/{episode}")
async def get_torrentio_tv(
    imdb_id: str,
    season: int,
    episode: int,
    service: StreamingService = Depends(get_streaming_service)
):
    """Get torrent streams from Torrentio for a TV episode."""
    if not imdb_id:
        return {"streams": []}
    streams = service.get_torrentio_streams(
        imdb_id, media_type="tv", season=season, episode=episode
    )
    return {"streams": streams}

# Keep backward-compatible catch-all route last
@router.get("/{imdb_id}")
async def get_streams(
    imdb_id: str,
    service: StreamingService = Depends(get_streaming_service)
):
    """Get available streams for a movie by IMDB ID (legacy)."""
    if not imdb_id:
        return {"streams": []}
    streams = service.get_movie_streams(imdb_id)
    return {"streams": streams}
