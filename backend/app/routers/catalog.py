from fastapi import APIRouter, Depends, HTTPException, Query
from typing import List, Dict, Any, Optional
from app.services.ml_service import RecommenderService
from app.services.tmdb import TMDBService
from pydantic import BaseModel

router = APIRouter(prefix="/catalog", tags=["catalog"])

def get_recommender():
    return RecommenderService()

def get_tmdb():
    return TMDBService()

class HomeRequest(BaseModel):
    liked_movie_ids: List[int] = []
    media_type: str = "movie"  # "movie" or "tv"
    refresh: bool = False  # When True, fetch from random pages for variety

@router.post("/home")
async def get_home_content(
    request: HomeRequest,
    ml_service: RecommenderService = Depends(get_recommender),
    tmdb_service: TMDBService = Depends(get_tmdb)
):
    """
    Get aggregated content for the Homepage.
    Supports media_type switch: 'movie' or 'tv'
    When refresh=True, fetches from randomized discover pages for variety.
    """
    try:
        import random
        carousels = []
        hero_item = None
        trending = []
        top_rated = []

        # ── CONTENT FILTERS ──
        BLACKLIST = [
            "nymphomaniac", "secretary", "young & beautiful", "malena", "365 days", 
            "fifty shades", "love", "blue is the warmest", "lolita", "showgirls", 
            "basic instinct", "tayuan", "kama", "palitan", "x deal", "boso", "bula", 
            "salakab", "pukpok", "siphayo", "tukso", "kangkong"
        ]
        # TMDB genre IDs to suppress from home feed
        KIDS_GENRES = {10762, 10751}  # 10762=Kids, 10751=Family
        
        def is_clean(item):
            title = item.get('title', item.get('name', ''))
            if not title: return True
            t = title.lower()
            for b in BLACKLIST:
                if b in t: return False
            if item.get('vote_count', 0) < 50:
                return False
            # Block pure kids/family content — but allow Animation (16) if it's NOT kids-targeted
            genres = item.get('genre_ids', [])
            if 10762 in genres:
                return False  # Pure kids content
            # If it's Animation (16) AND Family (10751) with low rating = probably a children's movie
            if 16 in genres and 10751 in genres and item.get('vote_average', 0) < 7.0:
                return False
            return True

        def normalize_tv(items):
            clean_items = []
            for item in items:
                if not is_clean(item): continue
                title = item.get('name', item.get('title', ''))
                item['title'] = title
                if 'first_air_date' in item and 'release_date' not in item:
                    item['release_date'] = item['first_air_date']
                item['media_type'] = 'tv'
                clean_items.append(item)
            return clean_items

        def normalize_movie(items):
            clean_items = []
            for item in items:
                if not is_clean(item): continue
                title = item.get('title', item.get('name', ''))
                item['title'] = title
                item['media_type'] = 'movie'
                clean_items.append(item)
            return clean_items

        def inject_personalization(base_list, personal_recs, ratio=0.15):
            if not personal_recs or not base_list: return base_list
            inject_count = max(1, int(len(base_list) * ratio))
            pool = personal_recs.copy()
            random.shuffle(pool)
            base_ids = {x['id'] for x in base_list}
            to_inject = [x for x in pool if x['id'] not in base_ids][:inject_count]
            if not to_inject: return base_list
            result = base_list.copy()
            for item in to_inject:
                idx = random.randint(1, len(result))
                result.insert(idx, item)
            return result
        def normalize_ml_movie(items):
            """Normalize ML recommendations — skip vote_count filter since local dataset items may lack it."""
            clean_items = []
            for item in items:
                title = item.get('title', item.get('name', ''))
                if not title: continue
                t = title.lower()
                blocked = False
                for b in BLACKLIST:
                    if b in t:
                        blocked = True
                        break
                if blocked: continue
                item['title'] = title
                item['media_type'] = 'movie'
                clean_items.append(item)
            return clean_items

        def pick_hero(candidates):
            """Pick hero from good quality candidates to ensure variety, avoiding being too strict."""
            if not candidates: return None
            
            good_candidates = []
            for c in candidates:
                va = c.get('vote_average', 0) or 0
                vc = c.get('vote_count', 0) or 0
                pop = c.get('popularity', 0) or 0
                
                # Good movies/series: decent rating/votes OR high popularity (latest trends)
                if (va >= 6.0 and vc >= 100) or pop > 200:
                    good_candidates.append(c)
            
            # If the filter was too strict and removed everything, fallback to top half of popularity
            if not good_candidates:
                sorted_by_pop = sorted(candidates, key=lambda x: x.get('popularity', 0), reverse=True)
                good_candidates = sorted_by_pop[:max(10, len(candidates) // 2)]
                
            return random.choice(good_candidates)

        import asyncio

        # ── PRE-FETCH PERSONAL RECS (safe — never crashes) ──
        personal_recs_global = []
        if request.liked_movie_ids:
            try:
                print(f"[Picked for You] Fetching recs for {len(request.liked_movie_ids)} liked movies...")
                raw_recs = ml_service.get_recommendations_for_user(request.liked_movie_ids, limit=120)
                print(f"[Picked for You] ML returned {len(raw_recs) if raw_recs else 0} raw recommendations")
                if raw_recs:
                    personal_recs_global = normalize_ml_movie(raw_recs)
                    print(f"[Picked for You] After normalization: {len(personal_recs_global)} clean items")
            except Exception as ml_err:
                print(f"[Picked for You] ML recommendation engine error (non-fatal): {ml_err}")
                import traceback
                traceback.print_exc()
                personal_recs_global = []
        else:
            print("[Picked for You] No liked_movie_ids provided — skipping")

        # ── PRE-FETCH TV RECS ──
        tv_recs_global = []
        if request.media_type == "tv" and request.liked_movie_ids:
            try:
                print(f"[TV Recs] Fetching TV recs using liked ids...")
                sample_ids = random.sample(request.liked_movie_ids, min(5, len(request.liked_movie_ids)))
                raw_tv = []
                for tid in sample_ids:
                    recs = await tmdb_service.get_tv_recommendations(tid)
                    if recs: raw_tv.extend(recs)
                if raw_tv:
                    tv_recs_global = normalize_tv(raw_tv)
                    seen_tv = set()
                    tv_recs_global = [x for x in tv_recs_global if x['id'] not in seen_tv and not seen_tv.add(x['id'])]
                    print(f"[TV Recs] Generated {len(tv_recs_global)} recommendations.")
            except Exception as e:
                print(f"[TV Recs] Error: {e}")        # TMDB genre exclusion string: Kids=10762
        without_kids = "10762"

        if request.refresh:
            # ── REFRESH MODE ──
            if request.media_type == "tv":
                trending_res, pop_res1, pop_res2, discover_pop, on_air_res = await asyncio.gather(
                    tmdb_service.get_trending_tv("week"),
                    tmdb_service.discover_tv(sort_by="popularity.desc", vote_count_gte=500, page=random.randint(1, 3)),
                    tmdb_service.discover_tv(sort_by="popularity.desc", vote_count_gte=500, page=random.randint(4, 6)),
                    tmdb_service.discover_tv(sort_by="vote_average.desc", vote_count_gte=3000, page=random.randint(1, 2)),
                    tmdb_service.get_on_the_air()
                )
                trending = normalize_tv(trending_res)
                popular_catalog = normalize_tv(pop_res1.get("results", []) + pop_res2.get("results", []))
                seen = set()
                popular_catalog = [x for x in popular_catalog if x['id'] not in seen and not seen.add(x['id'])]
                random.shuffle(popular_catalog)

                popular = normalize_tv(discover_pop.get("results", []))
                on_air = normalize_tv(on_air_res)
                random.shuffle(trending)
                random.shuffle(on_air)
                random.shuffle(popular)
                
                carousels.append({"title": "Trending Series", "items": trending, "source": "tmdb"})
                if tv_recs_global:
                    tv_row = tv_recs_global.copy()
                    random.shuffle(tv_row)
                    carousels.append({"title": "Picked for You", "items": tv_row[:40], "source": "tmdb"})
                carousels.append({"title": "Currently Airing", "items": on_air, "source": "tmdb"})
                carousels.append({"title": "Top Rated Series", "items": popular, "source": "tmdb"})
                carousels.append({"title": "Popular Picks", "items": popular_catalog[:60], "source": "tmdb"})
            else:
                trending_res, pop_res1, pop_res2, discover_pop, new_rel_res = await asyncio.gather(
                    tmdb_service.get_trending_movies("week"),
                    tmdb_service.discover_movies(sort_by="popularity.desc", vote_count_gte=500, page=random.randint(1, 3)),
                    tmdb_service.discover_movies(sort_by="popularity.desc", vote_count_gte=500, page=random.randint(4, 6)),
                    tmdb_service.discover_movies(sort_by="vote_average.desc", vote_count_gte=3000, release_date_gte="2010-01-01", page=random.randint(1, 2)),
                    tmdb_service.get_now_playing()
                )
                trending = normalize_movie(trending_res)
                popular_catalog = normalize_movie(pop_res1.get("results", []) + pop_res2.get("results", []))
                seen = set()
                popular_catalog = [x for x in popular_catalog if x['id'] not in seen and not seen.add(x['id'])]

                popular = normalize_movie(discover_pop.get("results", []))
                new_releases = normalize_movie(new_rel_res)
                random.shuffle(trending)
                random.shuffle(popular)
                random.shuffle(new_releases)
                random.shuffle(popular_catalog)

                # Inject 10-15% personalization
                trending = inject_personalization(trending, personal_recs_global, 0.15)
                popular = inject_personalization(popular, personal_recs_global, 0.15)
                new_releases = inject_personalization(new_releases, personal_recs_global, 0.10)
                popular_catalog = inject_personalization(popular_catalog[:60], personal_recs_global, 0.15)
                
                carousels.append({"title": "Trending Now", "items": trending, "source": "tmdb"})
                
                if personal_recs_global:
                    personal_row = personal_recs_global.copy()
                    random.shuffle(personal_row)
                    carousels.append({"title": "Picked for You", "items": personal_row[:40], "source": "local"})
                        
                carousels.append({"title": "Top Rated Movies", "items": popular, "source": "tmdb"})
                carousels.append({"title": "New Releases", "items": new_releases, "source": "tmdb"})
                carousels.append({"title": "Popular Picks", "items": popular_catalog, "source": "tmdb"})

            # Hero: strictly prioritize Latest and Trending content (no old popular classics)
            if request.media_type == "tv":
                hero_pool = (trending or []) + (on_air or [])
            else:
                hero_pool = (trending or []) + (new_releases or [])
            hero_item = pick_hero(hero_pool)
        else:
            # ── NORMAL MODE ──
            if request.media_type == "tv":
                trending_res, pop_res1, pop_res2, discover_pop, on_air_res = await asyncio.gather(
                    tmdb_service.get_trending_tv("week"),
                    tmdb_service.discover_tv(sort_by="popularity.desc", vote_count_gte=500, page=1),
                    tmdb_service.discover_tv(sort_by="popularity.desc", vote_count_gte=500, page=2),
                    tmdb_service.discover_tv(sort_by="vote_average.desc", vote_count_gte=3000, page=1),
                    tmdb_service.get_on_the_air()
                )
                trending = normalize_tv(trending_res)
                popular_catalog = normalize_tv(pop_res1.get("results", []) + pop_res2.get("results", []))
                seen = set()
                popular_catalog = [x for x in popular_catalog if x['id'] not in seen and not seen.add(x['id'])]
                
                top_rated = normalize_tv(discover_pop.get("results", []))
                on_air = normalize_tv(on_air_res)

                carousels.append({"title": "Trending Series", "items": trending, "source": "tmdb"})
                if tv_recs_global:
                    tv_row = tv_recs_global.copy()
                    random.shuffle(tv_row)
                    carousels.append({"title": "Picked for You", "items": tv_row[:40], "source": "tmdb"})
                carousels.append({"title": "Currently Airing", "items": on_air, "source": "tmdb"})
                carousels.append({"title": "Top Rated Series", "items": top_rated, "source": "tmdb"})
                carousels.append({"title": "Popular Picks", "items": popular_catalog[:60], "source": "tmdb"})
            else:
                trending_res, pop_res1, pop_res2, discover_pop, new_rel_res = await asyncio.gather(
                    tmdb_service.get_trending_movies("week"),
                    tmdb_service.discover_movies(sort_by="popularity.desc", vote_count_gte=1000, page=1),
                    tmdb_service.discover_movies(sort_by="popularity.desc", vote_count_gte=1000, page=2),
                    tmdb_service.discover_movies(sort_by="vote_average.desc", vote_count_gte=5000, release_date_gte="2010-01-01", page=1),
                    tmdb_service.get_now_playing()
                )
                trending = normalize_movie(trending_res)
                popular_catalog = normalize_movie(pop_res1.get("results", []) + pop_res2.get("results", []))
                seen = set()
                popular_catalog = [x for x in popular_catalog if x['id'] not in seen and not seen.add(x['id'])]

                top_rated = normalize_movie(discover_pop.get("results", []))
                new_releases = normalize_movie(new_rel_res)

                # Inject 10-15% personalization
                trending = inject_personalization(trending, personal_recs_global, 0.15)
                top_rated = inject_personalization(top_rated, personal_recs_global, 0.15)
                new_releases = inject_personalization(new_releases, personal_recs_global, 0.10)
                popular_catalog = inject_personalization(popular_catalog[:60], personal_recs_global, 0.15)

                carousels.append({"title": "Trending Now", "items": trending, "source": "tmdb"})
                
                if personal_recs_global:
                    personal_row = personal_recs_global.copy()
                    carousels.append({"title": "Picked for You", "items": personal_row[:40], "source": "local"})

                carousels.append({"title": "Top Rated Movies", "items": top_rated, "source": "tmdb"})
                carousels.append({"title": "New Releases", "items": new_releases, "source": "tmdb"})
                carousels.append({"title": "Popular Picks", "items": popular_catalog, "source": "tmdb"})

            # Hero: strictly prioritize Latest and Trending content (no old popular classics)
            if request.media_type == "tv":
                hero_pool = (trending or []) + (on_air or [])
            else:
                hero_pool = (trending or []) + (new_releases or [])
            hero_item = pick_hero(hero_pool)

        return {
            "hero_section": hero_item,
            "carousels": carousels,
            "media_type": request.media_type
        }
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/search")
async def search_catalog(
    q: str, 
    ml_service: RecommenderService = Depends(get_recommender),
    tmdb_service: TMDBService = Depends(get_tmdb)
):
    """
    Unified Search: Returns separate movies and series sections.
    Quality-ranked: higher vote counts and averages appear first.
    """
    if not q:
        return {"movies": [], "series": [], "results": []}
    
    movies = []
    series = []
    
    # 1. TMDB Movie Search
    tmdb_movies = await tmdb_service.search_movies(q)
    seen_ids = set()
    for t in tmdb_movies:
        if t['id'] in seen_ids:
            continue
        seen_ids.add(t['id'])
        movies.append({
            "id": t['id'],
            "title": t.get('title', ''),
            "poster_path": t.get('poster_path'),
            "vote_average": t.get('vote_average', 0),
            "vote_count": t.get('vote_count', 0),
            "release_date": t.get('release_date', ''),
            "popularity": t.get('popularity', 0),
            "source": "tmdb",
            "media_type": "movie",
            "hybrid_available": True
        })
    
    # 2. TMDB TV Search
    tmdb_tv = await tmdb_service.search_tv(q)
    seen_tv_ids = set()
    for t in tmdb_tv:
        if t['id'] in seen_tv_ids:
            continue
        seen_tv_ids.add(t['id'])
        series.append({
            "id": t['id'],
            "title": t.get('name', ''),
            "poster_path": t.get('poster_path'),
            "vote_average": t.get('vote_average', 0),
            "vote_count": t.get('vote_count', 0),
            "release_date": t.get('first_air_date', ''),
            "popularity": t.get('popularity', 0),
            "source": "tmdb",
            "media_type": "tv",
            "hybrid_available": True
        })
    
    # 3. Quality Sort: prioritize high popularity + vote_count + vote_average
    def quality_score(item):
        vc = item.get('vote_count', 0) or 0
        va = item.get('vote_average', 0) or 0
        pop = item.get('popularity', 0) or 0
        # Has poster bonus
        poster_bonus = 50 if item.get('poster_path') else 0
        return (pop * 0.4) + (vc * 0.01) + (va * 10) + poster_bonus
    
    movies.sort(key=quality_score, reverse=True)
    series.sort(key=quality_score, reverse=True)
    
    # Also return combined for backward compat
    combined = movies[:10] + series[:10]
    
    return {
        "query": q,
        "movies": movies[:20],
        "series": series[:20],
        "results": combined[:20]
    }

def _normalize_tv_details(details):
    """Helper to normalize TV Show data to match Movie format (Genres, Runtime)."""
    if not details:
        return details
        
    # 1. Title & Dates
    if 'name' in details:
        details['title'] = details.get('name')
    if 'first_air_date' in details:
        details['release_date'] = details.get('first_air_date')
    if 'original_name' in details:
        details['original_title'] = details.get('original_name')
        
    # 2. Runtime
    if 'episode_run_time' in details and details['episode_run_time']:
        details['runtime'] = details['episode_run_time'][0]
    else:
        details['runtime'] = 45 # Default
    
    # 3. GENRE MAPPING (TV IDs -> Movie Names)
    # 10759: Action & Adventure -> Action, Adventure
    # 10765: Sci-Fi & Fantasy -> Science Fiction, Fantasy
    # 10762: Kids -> Family
    if 'genres' in details:
        for g in details['genres']:
            gid = g.get('id')
            if gid == 10765: # Sci-Fi & Fantasy
                g['name'] = "Science Fiction, Fantasy"
            elif gid == 10759: # Action & Adventure
                g['name'] = "Action, Adventure"
            elif gid == 10762: # Kids
                g['name'] = "Family"
            elif gid == 10768: # War & Politics
                g['name'] = "War, Politics"
                
    return details

@router.get("/details/{tmdb_id}")


async def get_details(
    tmdb_id: int,
    media_type: Optional[str] = None,
    ml_service: RecommenderService = Depends(get_recommender),
    tmdb_service: TMDBService = Depends(get_tmdb)
):
    """
    Get details with ID COLLISION PROTECTION.
    """
    try:
        is_tv = False
        details = None
        
        if media_type == "tv":
            details = await tmdb_service.get_tv_details(tmdb_id)
            if details and 'id' in details:
                is_tv = True
                _normalize_tv_details(details)
            else:
                details = None
        elif media_type == "movie":
            details = await tmdb_service.get_movie_details(tmdb_id)
        
        if not details or 'id' not in details:
            # 1. Fetch from TMDB (Try Movie first, then TV) (Fallback if no media_type)
            details = await tmdb_service.get_movie_details(tmdb_id)
            is_tv = False

            if not details or 'id' not in details:
                # Fallback: Try TV Show Endpoint
                details = await tmdb_service.get_tv_details(tmdb_id)
                if details and 'id' in details:
                    is_tv = True
                    _normalize_tv_details(details)
        
        # 2. Check for ID Collision (Local vs TMDB)
        local_movie = ml_service.get_movie_by_id(tmdb_id)
        
        if local_movie and details and not is_tv:
            local_title = local_movie.get('title', '').strip().lower()
            tmdb_title = details.get('title', '').strip().lower()
            
            # If titles differ significantly, it's a collision (Local ID is reused or outdated)
            if local_title[:5] != tmdb_title[:5]: 
                print(f"ID Mismatch Detected: Local='{local_title}' vs TMDB='{tmdb_title}'")
                
                # REPAIR STRATEGY: 
                # REPAIR STRATEGY: Smart Dual Search
                print(f"Attempting to repair ID collision for '{local_title}'...")
                
                # Search Both
                movie_candidates = await tmdb_service.search_movies(local_title)
                tv_candidates = await tmdb_service.search_tv(local_title)
                
                best_match = None
                is_tv_repair = False
                
                # Candidate 1: Best Movie
                best_movie = movie_candidates[0] if movie_candidates else None
                movie_score = 0
                if best_movie:
                    import difflib
                    # Similarity 0-1
                    movie_score = difflib.SequenceMatcher(None, local_title, best_movie['title'].strip().lower()).ratio()
                    
                # Candidate 2: Best TV
                best_tv = tv_candidates[0] if tv_candidates else None
                tv_score = 0
                if best_tv:
                    import difflib
                    tv_score = difflib.SequenceMatcher(None, local_title, best_tv['name'].strip().lower()).ratio()
                
                # Decision
                # Bias slightly towards TV if scores are very close? Or strictly greedy?
                # "All of Us Are Dead" (TV) = 1.0. "When All of Us Are Dead..." (Movie) = 0.6.
                # "Loki" (TV) = 1.0. 
                
                if best_tv and (not best_movie or tv_score >= movie_score):
                    best_match = best_tv
                    is_tv_repair = True
                    print(f"Repair Decision: TV Show '{best_tv['name']}' (Score: {tv_score:.2f}) > Movie (Score: {movie_score:.2f})")
                elif best_movie:
                    best_match = best_movie
                    is_tv_repair = False
                    print(f"Repair Decision: Movie '{best_movie['title']}' (Score: {movie_score:.2f}) > TV (Score: {tv_score:.2f})")

                if best_match:
                    new_id = best_match['id']
                    title_match = best_match.get('title', best_match.get('name'))
                    print(f"Collision Repaired: Swapping Mismatched ID {tmdb_id} -> Correct ID {new_id} ({title_match})")
                    
                    # Fetch FULL details for the Correct ID
                    if is_tv_repair:
                        repaired_details = await tmdb_service.get_tv_details(new_id)
                        is_tv = True # Update global flag
                    else:
                        repaired_details = await tmdb_service.get_movie_details(new_id)
                        is_tv = False

                    if repaired_details and 'id' in repaired_details:
                        details = repaired_details
                        # Normalize if TV
                        if is_tv or 'name' in details:
                             _normalize_tv_details(details)
                        
                        tmdb_id = new_id # Update the ID for the response
                        local_movie = None # Treat as dynamic
                        print(f"Repair Successful: Loaded details for '{details.get('title')}'")
                    else:
                        print(f"Repair Incomplete: Found ID {new_id} but failed to fetch details. Keeping Local Data.")
                        details = None 
                    
                else:
                    print(f"Repair Failed: TMDB has no record of '{local_title}'. Fallback to Local Data.")
                    details = None 
            
        # If TMDB failed to match (or Repair failed), USE LOCAL DATA

            
        # If TMDB failed to match (or Repair failed), USE LOCAL DATA
        if (not details or 'id' not in details) and local_movie:
                 # Check if we mistakenly wiped local_movie (restore checks if needed, but here simple flow works)
                 print(f"Using Local Data Backup for '{local_movie['title']}'")
                 details = {
                     "id": local_movie['id'],
                     "title": local_movie['title'],
                     "overview": local_movie.get('overview', 'Plot unavailable.'),
                     "poster_path": local_movie.get('poster_path'),
                     "backdrop_path": local_movie.get('poster_path'), # Fallback
                     "release_date": local_movie.get('release_date', '2000-01-01'),
                     "vote_average": local_movie.get('vote_average', 0),
                     "genres": [{"id": 0, "name": g} for g in local_movie.get('genres', [])],
                     "hybrid_available": True # Enable hybrid for local too
                 }
                 # Since we rely on local, we can keep local_movie object for recs if we want, 
                 # BUT we generally want to force hybrid inference if we lack TMDB metadata?
                 # Actually, if we use Local Data, we should use Local Features if possible.
                 # But let's stick to the current flow: use local_movie object features if available.
                 pass

        if not details:
             raise HTTPException(status_code=404, detail="Movie not found in TMDB or Local DB")

        
        # 3. Get Recommendations 
        # CRITICAL: If we had an ID mismatch (local_movie is None checks failed), we MUST pass tmdb_id=None
        # to force the ML engine to look up by Title or use Dynamic details.
        # Otherwise, passing the ID will fetch the WRONG local movie again.
        
        # Re-check collision logic to be sure
        is_id_collided = False
        potential_local = ml_service.get_movie_by_id(tmdb_id)
        if potential_local:
             if potential_local['title'].strip().lower()[:5] != details['title'].strip().lower()[:5]:
                  is_id_collided = True
        
        query_id = details.get('id')
        if is_id_collided:
             query_id = None # Force Title lookup
              
        title = details.get('title', '')
        
        # Build movie_details for the ML engine's language filter
        inline_movie_details = {
            'title': title,
            'overview': details.get('overview', ''),
            'genres': details.get('genres', []),
            'original_language': details.get('original_language'),
            'cast': '',
            'keywords': ''
        }
        
        hybrid_recs = ml_service.get_hybrid_recommendations(
            title, tmdb_id=query_id, limit=10,
            movie_details=inline_movie_details
        )
        
        # Determine media type
        media_type = "tv" if is_tv else "movie"
        
        # Build response
        response = {
            "id": details.get('id'),
            "title": details.get('title'),
            "overview": details.get('overview'),
            "poster_path": details.get('poster_path'),
            "backdrop_path": details.get('backdrop_path'),
            "release_date": details.get('release_date'),
            "vote_average": details.get('vote_average'),
            "runtime": details.get('runtime'),
            "genres": details.get('genres', []),
            "credits": details.get('credits', {}),
            "videos": details.get('videos', {}),
            "recommendations": hybrid_recs['results'] if hybrid_recs['results'] else details.get('recommendations', {}).get('results', []),
            "hybrid_available": True,
            "recommendation_source": hybrid_recs.get('recommendation_source', 'tmdb'),
            "imdb_id": details.get('imdb_id'),
            "external_ids": details.get('external_ids'),
            "original_language": details.get('original_language'),
            "media_type": media_type
        }
        
        # Add TV-specific fields
        if is_tv:
            response["number_of_seasons"] = details.get('number_of_seasons', 0)
            response["number_of_episodes"] = details.get('number_of_episodes', 0)
            # Include seasons array (season number, name, episode count, poster, air date)
            raw_seasons = details.get('seasons', [])
            response["seasons"] = [
                {
                    "season_number": s.get('season_number'),
                    "name": s.get('name'),
                    "episode_count": s.get('episode_count'),
                    "poster_path": s.get('poster_path'),
                    "air_date": s.get('air_date'),
                    "overview": s.get('overview', '')
                }
                for s in raw_seasons
            ]
        
        return response
    except Exception as e:
        print(f"Error in details: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=404, detail="Movie not found")

@router.get("/tv/{tmdb_id}/season/{season_number}")
async def get_tv_season(
    tmdb_id: int,
    season_number: int,
    tmdb_service: TMDBService = Depends(get_tmdb)
):
    """
    Get all episodes for a specific season of a TV show.
    Returns episode list with names, overviews, stills, air dates.
    """
    try:
        season_data = await tmdb_service.get_tv_season(tmdb_id, season_number)
        
        if not season_data or 'episodes' not in season_data:
            raise HTTPException(status_code=404, detail="Season not found")
        
        episodes = []
        for ep in season_data.get('episodes', []):
            episodes.append({
                "episode_number": ep.get('episode_number'),
                "name": ep.get('name', f'Episode {ep.get("episode_number")}'),
                "overview": ep.get('overview', ''),
                "air_date": ep.get('air_date'),
                "still_path": ep.get('still_path'),
                "vote_average": ep.get('vote_average', 0),
                "runtime": ep.get('runtime'),
                "season_number": season_number
            })
        
        return {
            "season_number": season_data.get('season_number', season_number),
            "name": season_data.get('name', f'Season {season_number}'),
            "overview": season_data.get('overview', ''),
            "poster_path": season_data.get('poster_path'),
            "air_date": season_data.get('air_date'),
            "episodes": episodes
        }
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error fetching season {season_number} for TV {tmdb_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch season data")


@router.get("/discover")
async def discover_content(
    media_type: str = Query("movie", description="movie or tv"),
    sort_by: str = Query("popularity.desc", description="Sort field"),
    page: int = Query(1, ge=1, le=500),
    genre: Optional[str] = Query(None, description="Comma-separated genre IDs"),
    rating_min: Optional[float] = Query(None, ge=0, le=10),
    rating_max: Optional[float] = Query(None, ge=0, le=10),
    year: Optional[int] = Query(None),
    vote_count_min: Optional[int] = Query(None, ge=0),
    language: Optional[str] = Query(None, description="Original language filter, e.g. 'en'"),
    keywords: Optional[str] = Query(None, description="Comma-separated keyword IDs"),
    tmdb_service: TMDBService = Depends(get_tmdb)
):
    """
    Discover/Browse content with filtering, sorting, and pagination.
    Enforces quality defaults to prevent garbage/obscure results.
    """
    try:
        # Smart quality defaults — prevent garbage results
        effective_vote_min = vote_count_min
        if effective_vote_min is None:
            # Auto-set based on sort type to avoid obscure 10/10-rated movies with 2 votes
            if "vote_average" in sort_by:
                effective_vote_min = 300  # Rating sort MUST have vote floor
            else:
                effective_vote_min = 50   # Other sorts need a small floor

        if media_type == "tv":
            data = await tmdb_service.discover_tv(
                sort_by=sort_by, page=page,
                with_genres=genre,
                vote_avg_gte=rating_min,
                vote_avg_lte=rating_max,
                year=year,
                vote_count_gte=effective_vote_min,
                with_original_language=language,
                with_keywords=keywords
            )
        else:
            data = await tmdb_service.discover_movies(
                sort_by=sort_by, page=page,
                with_genres=genre,
                vote_avg_gte=rating_min,
                vote_avg_lte=rating_max,
                year=year,
                vote_count_gte=effective_vote_min,
                with_original_language=language
            )

        results = data.get("results", [])
        total_pages = min(data.get("total_pages", 1), 500)
        total_results = data.get("total_results", 0)

        # Normalize TV data
        if media_type == "tv":
            for item in results:
                if 'name' in item and 'title' not in item:
                    item['title'] = item['name']
                if 'first_air_date' in item and 'release_date' not in item:
                    item['release_date'] = item['first_air_date']
                item['media_type'] = 'tv'
        else:
            for item in results:
                item['media_type'] = 'movie'

        return {
            "results": results,
            "page": page,
            "total_pages": total_pages,
            "total_results": total_results,
            "media_type": media_type
        }
    except Exception as e:
        print(f"Error in discover: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/genres")
async def get_genres(
    media_type: str = Query("movie", description="movie or tv"),
    tmdb_service: TMDBService = Depends(get_tmdb)
):
    """Get available genres for movies or TV shows."""
    try:
        if media_type == "tv":
            genres = await tmdb_service.get_tv_genres()
        else:
            genres = await tmdb_service.get_movie_genres()
        return {"genres": genres}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

