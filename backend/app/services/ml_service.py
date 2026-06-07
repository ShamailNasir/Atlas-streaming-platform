import os
import joblib
import pandas as pd
from typing import List, Dict, Optional, Any

# Paths to pre-trained model files
BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA_DIR = os.path.join(BASE_DIR, "models")

MOVIE_LIST_PATH = os.path.join(DATA_DIR, "movie_list.pkl")
SIMILARITY_PATH = os.path.join(DATA_DIR, "similarity.pkl")
USER_MOVIE_MATRIX_PATH = os.path.join(DATA_DIR, "user_movie_matrix.pkl")
COLLABORATIVE_MODEL_PATH = os.path.join(DATA_DIR, "collaborative_model.pkl")
# NEW: Dynamic Models
TFIDF_MODEL_PATH = os.path.join(DATA_DIR, "tfidf_model.pkl")
TFIDF_MATRIX_PATH = os.path.join(DATA_DIR, "tfidf_matrix.pkl")

class RecommenderService:
    _instance = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(RecommenderService, cls).__new__(cls)
            cls._instance.movie_list = None
            cls._instance.similarity = None
            cls._instance.user_movie_matrix = None
            cls._instance.collaborative_model = None
            # NEW
            cls._instance.tfidf_model = None
            cls._instance.tfidf_matrix = None
            cls._instance.is_loaded = False
        return cls._instance

    def load_models(self):
        """Loads all heavy models into memory. Safe to call multiple times."""
        if self.is_loaded:
            print("Models already loaded.")
            return

        print("Loading models... This may take a moment.")
        try:
            # Using joblib.load because the files are likely joblib dumps (compressed pickles)
            self.movie_list = joblib.load(MOVIE_LIST_PATH)
            self.similarity = joblib.load(SIMILARITY_PATH)
            self.user_movie_matrix = joblib.load(USER_MOVIE_MATRIX_PATH)
            self.collaborative_model = joblib.load(COLLABORATIVE_MODEL_PATH)
            
            # Load Dynamic Models (Fail gracefully if they don't exist yet - for transitioning)
            if os.path.exists(TFIDF_MODEL_PATH):
                self.tfidf_model = joblib.load(TFIDF_MODEL_PATH)
                self.tfidf_matrix = joblib.load(TFIDF_MATRIX_PATH)
                
            self.is_loaded = True
            print("All models loaded successfully.")
        except FileNotFoundError as e:
            print(f"Error loading models: {e}")
            raise e
        except Exception as e:
            print(f"Unexpected error loading models: {e}")
            raise e

    def _format_movie_result(self, movie_row: pd.Series, score: float = 1.0) -> Dict[str, Any]:
        """Helper to format a dataframe row into a rich dictionary."""
        # Handle genres if it's a list or string representation of a list
        genres = movie_row.get('genres', [])
        if isinstance(genres, str):
            # Simplistic parsing if it's a string
            # Check if it looks like a python list string "['Action', 'Comedy']"
            if genres.startswith("[") and genres.endswith("]"):
                 try:
                     import ast
                     genres = ast.literal_eval(genres)
                 except:
                     pass
            # Otherwise assume comma separated "Action, Comedy"
            else:
                genres = [g.strip() for g in genres.split(',') if g.strip()]
            
        return {
            "id": int(movie_row['id']),
            "title": str(movie_row['title']),
            "year": str(movie_row.get('release_date', ''))[:4] if pd.notna(movie_row.get('release_date')) else "Unknown",
            "genres": genres,
            "poster_url": f"https://image.tmdb.org/t/p/w500{movie_row.get('poster_path', '')}" if pd.notna(movie_row.get('poster_path')) else None,
            "match_score": round(float(score), 2)
        }

    def _create_dynamic_soup(self, details: Dict[str, Any]) -> str:
        """Creates metadata soup for a new movie on the fly."""
        title = str(details.get('title', '')).lower()
        overview = str(details.get('overview', '')).lower()
        
        # Handle genres (can be list of dicts from TMDB API or list of strings)
        genres_raw = details.get('genres', [])
        if isinstance(genres_raw, list) and genres_raw and isinstance(genres_raw[0], dict):
            # [{'id': 28, 'name': 'Action'}, ...]
            genres = " ".join([g['name'].lower() for g in genres_raw])
        elif isinstance(genres_raw, list):
            # ['Action', 'Comedy']
            genres = " ".join([str(g).lower() for g in genres_raw])
        else:
            genres = str(genres_raw).lower()
            
        # We don't have Keywords/Cast in basic details usually, but that's okay.
        # Weighting: Title(2x) + Genres(4x) + Overview
        return (title + " " + title + " " + 
                genres + " " + genres + " " + genres + " " + genres + " " + 
                overview)

    def get_content_recommendations(self, title: str, tmdb_id: int = None, limit: int = 20, movie_details: Dict[str, Any] = None) -> List[Dict[str, Any]]:
        """
        Get Content-Based Recommendations.
        Priority:
        1. Pre-computed Similarity (Fast) - if movie is in DB.
        2. Dynamic Similarity (Real-time) - if movie is NEW (provided we have details).
        """
        if not self.is_loaded:
            self.load_models()
        
        try:
            indices = None
            
            # 1. Lookup by ID (Priority)
            if tmdb_id is not None:
                match = self.movie_list[self.movie_list['id'] == tmdb_id]
                if not match.empty:
                    indices = [match.index[0]]
            
            # 2. Lookup by Title (Fallback)
            if indices is None:
                matched_movies = self.movie_list[self.movie_list['title'].str.lower() == title.lower()]
                if matched_movies.empty:
                    # Partial match
                    matched_movies = self.movie_list[self.movie_list['title'].str.contains(title, case=False, na=False)]
                
                if not matched_movies.empty:
                     indices = [matched_movies.index[0]]

            
            # --- SHARED RERANKING LOGIC ---
            import math
            
            # Determine Query Language BEFORE truncation so we can properly filter
            query_language = None
            if indices is not None:
                query_language = self.movie_list.iloc[indices[0]].get('original_language')
            elif movie_details:
                query_language = movie_details.get('original_language')
            
            # 1. Get Top Candidates (Huge pool to ensure we don't lose foreign media before language filtering)
            initial_pool_size = limit * 20 # usually 400
            pool_size = limit * 3 # 60
            if indices is not None:
                # Local Path
                idx = indices[0]
                sim_scores = list(enumerate(self.similarity[idx]))
                sim_scores = sorted(sim_scores, key=lambda x: x[1], reverse=True)
                sim_scores = sim_scores[1:initial_pool_size+1]
            elif movie_details and self.tfidf_model is not None:
                # Dynamic Path
                print(f"Movie '{title}' not in DB. Generating Dynamic Recommendations...")
                soup = self._create_dynamic_soup(movie_details)
                tfidf_vector = self.tfidf_model.transform([soup])
                from sklearn.metrics.pairwise import linear_kernel
                cosine_sim = linear_kernel(tfidf_vector, self.tfidf_matrix)
                sim_scores = list(enumerate(cosine_sim[0]))
                sim_scores = sorted(sim_scores, key=lambda x: x[1], reverse=True)
                sim_scores = sim_scores[0:initial_pool_size]
            else:
                 print(f"Movie '{title}' not found and no dynamic details provided.")
                 return []

            # 2. Re-Rank by Popularity and Language (Fix "Trash" Recommendations)
            reranked_results = []
            for i, score in sim_scores:
                movie_row = self.movie_list.iloc[i]
                vote_count = movie_row.get('vote_count', 0)
                item_language = movie_row.get('original_language')
                
                # Log-based popularity boost
                pop_weight = 0
                if vote_count > 0:
                    pop_weight = math.log10(vote_count) * 0.05
                
                # Major penalty for very low votes (Trash Filter)
                if vote_count < 50:
                    pop_weight -= 0.2
                
                final_score = score * (1 + pop_weight)

                # Cultural/Language Enforcement Filter
                # Strategy:
                #   - Same language: boost 1.3x (reward cultural match)
                #   - Regional languages (ko/ja/zh/hi/te/ta/th): extreme penalty 0.01x
                #     when query OR item is regional but they don't match
                #   - Generic cross-language mismatch (en->fr, en->ru, etc): 0.15x
                #     soft demote — still shows up if similarity is very high, but won't dominate
                regional_languages = ['ko', 'ja', 'zh', 'hi', 'te', 'ta', 'th', 'ml', 'kn', 'bn', 'mr']
                if query_language and item_language:
                    q_lang = str(query_language)
                    i_lang = str(item_language)
                    if q_lang == i_lang:
                        # Same language — boost
                        final_score *= 1.3
                    elif q_lang in regional_languages or i_lang in regional_languages:
                        # Either side is regional — strict cultural wall
                        final_score *= 0.01
                    else:
                        # Generic mismatch (e.g., en->ru, en->fr, es->en)
                        # Soft penalty: allows through only if raw similarity is very strong
                        final_score *= 0.15
                
                
                reranked_results.append({
                    'row': movie_row,
                    'final_score': final_score,
                    'sim_score': score
                })
            
            # 3. Sort by Final Score
            reranked_results.sort(key=lambda x: x['final_score'], reverse=True)
            
            # 4. Format
            results = []
            for item in reranked_results[:pool_size]: # Pass a decent sized pool to hybrid blending
                # WE MUST PASS final_score SO HYBRID BLENDING DROPS PENALIZED ITEMS
                results.append(self._format_movie_result(item['row'], item['final_score'])) 
            
            return results
       
        except Exception as e:
            print(f"Error getting content recommendations: {e}")
            return []

    def _create_dynamic_soup(self, details: Dict[str, Any]) -> str:
        """Mirror the logic in engine.py with HEAVY genre weighting."""
        title = str(details.get('title', '')).lower()
        overview = str(details.get('overview', '')).lower()
        
        # Handle genres (list of dicts or list of strings)
        genres_data = details.get('genres', [])
        if isinstance(genres_data, list):
             # If [{'name': 'Action'}, ...]
             if len(genres_data) > 0 and isinstance(genres_data[0], dict):
                 genres = " ".join([g['name'] for g in genres_data])
             else:
                 genres = " ".join(genres_data)
        else:
            genres = str(genres_data)
        
        # GENRE NORMALIZATION (TV -> Movie)
        # Fixes "Sci-Fi & Fantasy" (TV) != "Science Fiction" (Movie)
        genres = genres.lower()
        genres = genres.replace('sci-fi', 'science fiction')
        genres = genres.replace('action & adventure', 'action adventure')
        genres = genres.replace('&', ' ')
        genres = genres.replace('-', ' ')
        
        # KEYWORDS & CAST (Dynamic from Frontend)
        keywords = str(details.get('keywords', '')).lower()
        cast = str(details.get('cast', '')).lower()
        
        # The Recipe: Title(2x) + Genres(8x) + Keywords + Cast + Overview
        return (title + " " + title + " " + 
                genres + " " + genres + " " + genres + " " + genres + " " + 
                genres + " " + genres + " " + genres + " " + genres + " " + 
                keywords + " " + cast + " " + overview)


    def get_collaborative_recommendations(self, title: str, tmdb_id: int = None, limit: int = 20, movie_details: Dict[str, Any] = None) -> List[Dict[str, Any]]:
        """
        Get Item-Item Collaborative Filtering Recommendations (Nearest Neighbors).
        """
        if not self.is_loaded or self.collaborative_model is None:
            return []

        try:
            # 1. Find movie ID in matrix
            target_id = None
            
            if tmdb_id is not None:
                if tmdb_id in self.user_movie_matrix.columns:
                    target_id = tmdb_id
            
            if target_id is None:
                matches = self.movie_list[self.movie_list['title'].str.lower() == title.lower()]
                if not matches.empty:
                    cid = matches.iloc[0]['id']
                    if cid in self.user_movie_matrix.columns:
                        target_id = cid
            
            if target_id is None:
                return [] 
            
            col_idx = self.user_movie_matrix.columns.get_loc(target_id)
            movie_vector = self.user_movie_matrix.iloc[:, col_idx].values.reshape(1, -1)
            
            distances, indices = self.collaborative_model.kneighbors(movie_vector, n_neighbors=limit+1)
            
            results = []
            raw_indices = indices.flatten()[1:]
            raw_distances = distances.flatten()[1:]
            
            query_language = None
            if target_id is not None:
                query_match = self.movie_list[self.movie_list['id'] == target_id]
                if not query_match.empty:
                    query_language = query_match.iloc[0].get('original_language')
            elif movie_details:
                query_language = movie_details.get('original_language')

            for i, neighbor_col_pos in enumerate(raw_indices):
                try:
                    neighbor_id = self.user_movie_matrix.columns[neighbor_col_pos]
                    neighbor_match = self.movie_list[self.movie_list['id'] == neighbor_id]
                    if not neighbor_match.empty:
                        row = neighbor_match.iloc[0]
                        score = 1 - raw_distances[i]
                        item_language = row.get('original_language')
                        
                        # Cultural/Language Enforcement Filter (mirrors content filter)
                        regional_languages = ['ko', 'ja', 'zh', 'hi', 'te', 'ta', 'th', 'ml', 'kn', 'bn', 'mr']
                        if query_language and item_language:
                            q_lang = str(query_language)
                            i_lang = str(item_language)
                            if q_lang == i_lang:
                                score *= 1.3
                            elif q_lang in regional_languages or i_lang in regional_languages:
                                score *= 0.01
                            else:
                                score *= 0.15
                                    
                        results.append(self._format_movie_result(row, score))
                except IndexError:
                    continue
            # Sort by penalized score so language-demoted items sink
            results.sort(key=lambda x: x['match_score'], reverse=True)
            return results
        except Exception as e:
            # print(f"Collaborative filtering error: {e}")
            return []

    def get_hybrid_recommendations(self, title: str, tmdb_id: int = None, limit: int = 20, alpha: float = 0.3, beta: float = 0.7, movie_details: Dict[str, Any] = None) -> Dict[str, Any]:
        """
        Hybrid Logic with ID precision.
        """
        if not self.is_loaded:
            self.load_models()

        candidate_pool_size = 50
        collab_candidates = self.get_collaborative_recommendations(title, tmdb_id=tmdb_id, limit=candidate_pool_size, movie_details=movie_details)
        content_candidates = self.get_content_recommendations(title, tmdb_id=tmdb_id, limit=candidate_pool_size, movie_details=movie_details)

        # Smart Weight Rebalancing:
        # If collab returned mostly language-penalized garbage (avg score < 0.02),
        # redistribute its weight to content so good results don't get diluted
        effective_alpha = alpha
        effective_beta = beta
        
        if collab_candidates:
            avg_collab_score = sum(c['match_score'] for c in collab_candidates) / len(collab_candidates)
            useful_collab = [c for c in collab_candidates if c['match_score'] > 0.02]
            if avg_collab_score < 0.02 or len(useful_collab) < 3:
                # Collab is worthless for this query — go content-heavy
                effective_alpha = 0.95
                effective_beta = 0.05
        
        if not collab_candidates:
            effective_alpha = 1.0
            effective_beta = 0.0

        hybrid_map = {}
        
        def blend_scores(candidates, weight):
            for item in candidates:
                mid = item['id']
                score_contrib = item['match_score'] * weight
                if mid in hybrid_map:
                    hybrid_map[mid]['score'] += score_contrib
                else:
                    hybrid_map[mid] = {'score': score_contrib, 'data': item}

        blend_scores(content_candidates, weight=effective_alpha)
        blend_scores(collab_candidates, weight=effective_beta)
        
        # 4. Format Results
        final_results = []
        for mid, info in hybrid_map.items():
            item = info['data']
            # Final score is the sum of weighted contributions
            final_score = info['score']
            
            # Sanitize Score (Handle NaN/Inf)
            if pd.isna(final_score) or final_score == float('inf') or final_score == float('-inf'):
                final_score = 0.0
            
            # CLAMP SCORE (Fix "500% Match")
            final_score = min(final_score, 1.0)
            
            item['match_score'] = round(final_score, 3)
            
            # QUALITY CONTROL THRESHOLD
            # Adjusted from 0.15 to 0.05 to allow more results while filtering noise
            if item['match_score'] < 0.05: 
                continue

            # Sanitize Item Data (Recursively handle NaNs in the dictionary)
            # Simplest way: Helper to clean dict
            def clean_nan(v):
                if isinstance(v, (list, dict, tuple)):
                    return v
                return None if pd.isna(v) else v
                
            item = {k: clean_nan(v) for k, v in item.items()}
            final_results.append(item)
            
        # Sort desc by final hybrid score
        final_results.sort(key=lambda x: x['match_score'], reverse=True)
        
        # 5. Determine source label
        source = "hybrid_weighted"
        if not collab_candidates:
            source = "content_fallback"
        elif not content_candidates:
            source = "collaborative_only"
            
        # 6. ADULT / SAFETY FILTER (User Request)
        # Check if Query Movie is Family/Kids
        is_safe_mode = False
        query_genres = []
        
        # Try to get genres from movie_details (Dynamic) or Local DB lookup
        if movie_details and 'genres' in movie_details:
             # handle list of dicts or list of strings
             gs = movie_details['genres']
             if gs and isinstance(gs[0], dict):
                 query_genres = [g['name'] for g in gs]
             else:
                 query_genres = gs
        else:
             # Look up local
             temp_matches = self.movie_list[self.movie_list['title'].str.lower() == title.lower()]
             if not temp_matches.empty:
                 g_str = str(temp_matches.iloc[0]['genres'])
                 query_genres = g_str.split(' ') # simplified storage check
        
        # Check keywords/genres
        safe_triggers = {'Family', 'Animation', 'Kids', 'Children'}
        if any(g in str(query_genres) for g in safe_triggers):
             is_safe_mode = True
        
        cleaned_results = []
        if is_safe_mode:
             # Blacklist keywords for title
             bad_words = ['sex', 'erotic', 'massacre', 'orgasm', 'nympho', 'sadis']
             for item in final_results:
                  t_low = item['title'].lower()
                  if any(w in t_low for w in bad_words):
                       continue # Skip bad movie
                  cleaned_results.append(item)
             final_results = cleaned_results

        return {
            "query_movie": title,
            "recommendation_source": source,
            "weights": {"alpha_content": alpha, "beta_collab": beta},
            "results": final_results[:limit]
        }

    def get_popular_local(self, limit: int = 20) -> List[Dict[str, Any]]:
        """Return top movies by popularity from local data."""
        if not self.is_loaded:
            self.load_models()
        
    def get_movie_by_id(self, movie_id: int) -> Optional[Dict[str, Any]]:
        """Retrieve a single movie row by ID from local data."""
        if not self.is_loaded:
            self.load_models()
        try:
            match = self.movie_list[self.movie_list['id'] == int(movie_id)]
            if not match.empty:
                return match.iloc[0].to_dict()
        except:
            pass
        return None

    def _get_valid_indices(self):
        """Helper to get indices of valid movies (non-adult, has poster, min votes)."""
        df = self.movie_list
        
        # 1. Base Mask: No Adult content
        if 'adult' in df.columns:
            # Handle string 'True'/'False' or boolean
            mask = df['adult'].astype(str).str.lower() != 'true'
        else:
            mask = pd.Series([True] * len(df), index=df.index)
            
        # 2. Must have poster path (STRICTER: Must start with / and be > 5 chars)
        mask &= df['poster_path'].notna()
        mask &= df['poster_path'].str.len() > 5
        mask &= df['poster_path'].str.startswith('/')
        
        # 3. Minimum Quality (Vote Count > 100) - increased threshold
        if 'vote_count' in df.columns:
            mask &= (df['vote_count'] > 100)
            
        return df[mask]

    def get_popular_local(self, limit: int = 20) -> List[Dict[str, Any]]:
        """Return top movies by popularity from local data (Cleaned)."""
        if not self.is_loaded:
            self.load_models()
        
        valid_movies = self._get_valid_indices()
        
        # Sort by popularity column
        if 'popularity' in valid_movies.columns:
            top_movies = valid_movies.sort_values(by='popularity', ascending=False).head(limit)
            return [self._format_movie_result(row, 1.0) for _, row in top_movies.iterrows()]
        return []

    def get_latest_local(self, limit: int = 20) -> List[Dict[str, Any]]:
        """Return newest movies by release_year from local data (Cleaned)."""
        if not self.is_loaded:
            self.load_models()
            
        valid_movies = self._get_valid_indices()

        if 'release_year' in valid_movies.columns:
            top_movies = valid_movies.sort_values(by='release_year', ascending=False).head(limit)
            return [self._format_movie_result(row, 1.0) for _, row in top_movies.iterrows()]
        return []

    def get_recommendations_for_user(self, liked_movie_ids: List[int], limit: int = 20) -> List[Dict[str, Any]]:
        """
        Generate personalized recommendations based on a list of liked movie IDs.
        Strategy:
        1. Aggregate candidates from all liked movies (Content + Collab).
        2. Score them based on frequency and similarity sum.
        """
        if not self.is_loaded:
            self.load_models()
            
        candidate_map = {}
        
        # For each liked movie, get recommendations
        for mid in liked_movie_ids:
            # Find title by ID
            movie_row = self.movie_list[self.movie_list['id'] == mid]
            if movie_row.empty:
                continue
            title = movie_row.iloc[0]['title']
            
            # HYBRID SOURCE: Get both Collab (Discovery) and Content (Similarity)
            # This ensures that even if Collab fails (sparse), Content returns similar genres.
            # Increased internal limit to 40 per source to ensure we can fill the requested 80-item buffer 
            # even if the user has only 1 liked movie.
            collab_recs = self.get_collaborative_recommendations(title, limit=40)
            content_recs = self.get_content_recommendations(title, tmdb_id=mid, limit=40)
            
            # Merge sources
            all_recs = collab_recs + content_recs
            
            for item in all_recs:
                rid = item['id']
                if rid in liked_movie_ids: continue # Don't recommend what they already liked
                
                score = item['match_score']
                if rid in candidate_map:
                    candidate_map[rid]['score'] += score
                    candidate_map[rid]['count'] += 1
                else:
                    candidate_map[rid] = {'data': item, 'score': score, 'count': 1}
        
        # Format results
        results = []
        raw_candidates = []
        max_score = 0.0

        for rid, info in candidate_map.items():
            # Boost score by frequency (if multiple liked movies suggest it)
            # Logic: Base Score + (Count Boost)
            final_score = info['score'] * (1 + (info['count'] * 0.1))
            
            # Sanitize Score (Handle NaN/Inf)
            if pd.isna(final_score) or final_score == float('inf') or final_score == float('-inf'):
                final_score = 0.0
            
            if final_score > max_score:
                max_score = final_score

            raw_candidates.append({'data': info['data'], 'final_score': final_score})

        # NORMALIZE SCORES (Soft Scaling)
        # User Feedback: "20% is trash". We want scores to feel "good" (50-95%).
        # Logic: 0.50 + (0.45 * (score / max_score))
        # This maps the relative best item to 95% and the relative worst (near 0) to 50%.
        
        scale_denom = max_score if max_score > 0 else 1.0

        for item in raw_candidates:
            # Calculate ratio (0.0 to 1.0)
            ratio = item['final_score'] / scale_denom
            
            # Apply Soft Shift: Mins at 50%, Max at 95%
            normalized_score = 0.50 + (0.45 * ratio)
            
            # Additional sanity check
            normalized_score = min(normalized_score, 0.99) # Cap at 99% (no 100% badges)
            
            # Format
            movie_data = item['data']
            movie_data['match_score'] = round(normalized_score, 3)
            
            # Helper to clean dict of any accidental NaNs
            def clean_nan(v):
                if isinstance(v, (list, dict, tuple)):
                    return v
                return None if pd.isna(v) else v
            movie_data = {k: clean_nan(v) for k, v in movie_data.items()}
            
            results.append(movie_data)
            
        results.sort(key=lambda x: x['match_score'], reverse=True)
        return results[:limit]
