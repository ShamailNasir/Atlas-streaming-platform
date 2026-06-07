import requests
import urllib.parse
from typing import List, Dict, Optional
import functools

# Headers to mimic a browser
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
}

TORRENTIO_BASE = "https://torrentio.strem.fun"

class StreamingService:
    def __init__(self):
        self.yts_api_url = "https://yts.mx/api/v2/list_movies.json"

    @functools.lru_cache(maxsize=100)
    def get_movie_streams(self, imdb_id: str) -> List[Dict]:
        """
        Fetch streams from YTS API for a given IMDB ID.
        Returns a list of stream objects: {title, quality, size, magnet, seeds, peers}
        """
        if not imdb_id or not imdb_id.startswith('tt'):
            return []

        print(f"Fetching streams for {imdb_id}...")
        
        try:
            # 1. Query YTS
            params = {"query_term": imdb_id}
            response = requests.get(self.yts_api_url, params=params, headers=HEADERS, timeout=5)
            
            if response.status_code == 200:
                data = response.json()
                if data.get('status') == 'ok' and data['data']['movie_count'] > 0:
                    movie = data['data']['movies'][0]
                    torrents = movie.get('torrents', [])
                    
                    streams = []
                    for t in torrents:
                        # Construct a nice title
                        quality = t.get('quality', 'Unknown')
                        type_ = t.get('type', '')
                        size = t.get('size', '')
                        seeds = t.get('seeds', 0)
                        peers = t.get('peers', 0)
                        
                        title = f"YTS {quality} {type_} ({size}) 👤{seeds}/{peers}"
                        
                        magnet = self._construct_magnet(t['hash'], movie['title'])
                        
                        streams.append({
                            "source": "YTS",
                            "title": title,
                            "quality": quality,
                            "size": size,
                            "magnet": magnet,
                            "hash": t['hash']
                        })
                    
                    return streams
            
            print(f"No streams found on YTS for {imdb_id}")
            
        except Exception as e:
            print(f"Error fetching YTS streams: {e}")
            # Fallback to Mock if network/parsing fails
            return self._get_mock_streams(imdb_id)
            
        return []

    def get_torrentio_streams(self, imdb_id: str, media_type: str = "movie", 
                               season: int = None, episode: int = None) -> List[Dict]:
        """
        Fetch streams from the public Torrentio Stremio addon.
        This is the same API that Stremio uses for Torrentio.
        
        URL format:
        - Movies: /stream/movie/{imdb_id}.json
        - Series: /stream/series/{imdb_id}:{season}:{episode}.json
        """
        if not imdb_id or not imdb_id.startswith('tt'):
            return []

        try:
            if media_type == "series" or media_type == "tv":
                s = season or 1
                e = episode or 1
                url = f"{TORRENTIO_BASE}/stream/series/{imdb_id}:{s}:{e}.json"
            else:
                url = f"{TORRENTIO_BASE}/stream/movie/{imdb_id}.json"

            print(f"[Torrentio] Fetching: {url}")
            response = requests.get(url, headers=HEADERS, timeout=8)
            
            if response.status_code == 200:
                data = response.json()
                raw_streams = data.get("streams", [])
                
                streams = []
                for s in raw_streams:
                    info_hash = s.get("infoHash", "")
                    title_raw = s.get("title", "Unknown")
                    name = s.get("name", "Torrentio")
                    
                    # Parse quality from title
                    quality = "Unknown"
                    for q in ["2160p", "4K", "1080p", "720p", "480p"]:
                        if q.lower() in title_raw.lower():
                            quality = q
                            break
                    
                    # Parse size from title (e.g., "💾 2.1 GB")
                    size = ""
                    if "💾" in title_raw:
                        size_part = title_raw.split("💾")[-1].strip().split("\n")[0].strip()
                        size = size_part
                    elif "GB" in title_raw or "MB" in title_raw:
                        import re
                        size_match = re.search(r'([\d.]+\s*(?:GB|MB))', title_raw)
                        if size_match:
                            size = size_match.group(1)
                    
                    # Parse seeds
                    seeds = 0
                    if "👤" in title_raw:
                        import re
                        seed_match = re.search(r'👤\s*(\d+)', title_raw)
                        if seed_match:
                            seeds = int(seed_match.group(1))
                    
                    # Build magnet link
                    magnet = ""
                    if info_hash:
                        dn = urllib.parse.quote(title_raw.split("\n")[0][:80])
                        magnet = f"magnet:?xt=urn:btih:{info_hash}&dn={dn}&tr=udp://tracker.opentrackr.org:1337/announce&tr=udp://open.demonii.com:1337/announce&tr=udp://tracker.openbittorrent.com:80&tr=udp://tracker.coppersurfer.tk:6969"
                    
                    # Use direct URL if available (debrid cached)
                    direct_url = s.get("url", "")
                    
                    # Extract a clean title (often the filename or group)
                    lines = [l.strip() for l in title_raw.split("\n") if l.strip() and not l.startswith("👤") and not l.startswith("💾")]
                    clean_title = lines[1] if len(lines) > 1 and "torrentio" in lines[0].lower() else (lines[0] if lines else "Unknown Stream")
                    
                    stream_obj = {
                        "source": name or "Torrentio",
                        "title": clean_title,
                        "quality": quality,
                        "size": size,
                        "seeds": seeds,
                        "hash": info_hash,
                    }
                    
                    if direct_url:
                        stream_obj["url"] = direct_url
                    elif magnet:
                        stream_obj["magnet"] = magnet
                    
                    streams.append(stream_obj)
                
                print(f"[Torrentio] Found {len(streams)} streams for {imdb_id}")
                return streams
            else:
                print(f"[Torrentio] HTTP {response.status_code} for {imdb_id}")
                return []
                
        except Exception as e:
            print(f"[Torrentio] Error: {e}")
            return []

    def _construct_magnet(self, info_hash: str, title: str) -> str:
        """Construct magnet link from hash."""
        encoded_title = urllib.parse.quote(title)
        return f"magnet:?xt=urn:btih:{info_hash}&dn={encoded_title}&tr=udp://open.demonii.com:1337/announce&tr=udp://tracker.openbittorrent.com:80&tr=udp://tracker.coppersurfer.tk:6969"

    def _get_mock_streams(self, imdb_id: str) -> List[Dict]:
        """Return mock streams when API is unreachable (Network Blocked)."""
        print(f"Returning MOCK streams for {imdb_id} due to network error.")
        return [
            {
                "source": "Mock (Network Blocked)",
                "title": "[MOCK] 1080p BluRay (2.1GB) 👤1205",
                "quality": "1080p",
                "size": "2.1GB",
                "magnet": "magnet:?xt=urn:btih:0000000000000000000000000000000000000000&dn=Mock+Movie&tr=udp://tracker.opentrackr.org:1337/announce",
                "hash": "mock_hash_1080p"
            },
            {
                "source": "Mock (Network Blocked)",
                "title": "[MOCK] 720p WEBRip (900MB) 👤540",
                "quality": "720p",
                "size": "900MB",
                "magnet": "magnet:?xt=urn:btih:0000000000000000000000000000000000000000&dn=Mock+Movie&tr=udp://tracker.opentrackr.org:1337/announce",
                "hash": "mock_hash_720p"
            }
        ]
